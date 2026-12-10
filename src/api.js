import { session, clearSession } from './session.js'
import { router } from './router.js'

const BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/$/, '')

// Query values: arrays/objects become JSON (filters, sorts, category); empty values are dropped.
function query(params = {}) {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue
    q.set(k, typeof v === 'object' && !(v instanceof Date) ? JSON.stringify(v) : String(v))
  }
  const s = q.toString()
  return s ? '?' + s : ''
}

export class ApiError extends Error {}

async function request(method, path, { params, body } = {}) {
  let res
  try {
    res = await fetch(BASE + path + query(params), {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(session.token ? { Authorization: 'Bearer ' + session.token } : {})
      },
      body: body !== undefined ? JSON.stringify(body) : undefined
    })
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi internet.')
  }
  // 401: token expired or invalid. 403 on a mobile route: this session was replaced. Both need a new login.
  if (res.status === 401 || (res.status === 403 && !path.includes('change-password'))) {
    clearSession()
    router.replace({ name: 'login', query: { expired: '1' } })
    throw new ApiError('Sesi berakhir. Silakan masuk kembali.')
  }
  if (res.status === 204) return null
  const text = await res.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  if (!res.ok) {
    const msg = data?.message || data?.title || (res.status >= 500 ? 'Terjadi kesalahan di server.' : 'Permintaan tidak valid.')
    throw new ApiError(msg)
  }
  return data
}

export const api = {
  get: (path, params) => request('GET', path, { params }),
  post: (path, body, params) => request('POST', path, { body: body ?? {}, params })
}

// Unwraps {count,data} and {data,total} list responses; plain arrays pass through.
export const rows = (r) => (Array.isArray(r) ? r : r?.data ?? [])

// SaveResult/MobileSimpleResponse: success:false is a business refusal with an Indonesian message.
export function ensureSaved(r) {
  if (!r?.success) throw new ApiError(r?.message || 'Gagal menyimpan.')
  return r
}

// Client-side codes for visits and mobile customers (server requires the client to make them, max 17 chars).
export const clientCode = (prefix) => {
  const d = new Date()
  const p = (n, l = 2) => String(n).padStart(l, '0')
  return `${prefix}${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}${p(Math.floor(Math.random() * 100))}`.slice(0, 17)
}

// Sync timestamps: local time without "Z"; the API rejects toISOString() values.
export const stamp = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

// Photos: downscale to 1280px JPEG, upload via /mobile/image, return the stored path.
export async function uploadPhoto(file, folder) {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height))
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * scale), height: Math.round(bmp.height * scale) })
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height)
  const b64 = canvas.toDataURL('image/jpeg', 0.8).split(',')[1]
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`
  const r = ensureSaved(await api.post('/mobile/image', { fileName: name, fileByte: b64, folder }))
  return r.data
}

export const imageUrl = (path) => (!path ? '' : /^(https?:|data:)/.test(path) ? path : `${BASE}/${String(path).replace(/^\//, '')}`)

export function currentPosition() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve({ lat: 0, lng: 0 })
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve({ lat: 0, lng: 0 }),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    )
  })
}
