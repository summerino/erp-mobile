import { api, rows, ApiError } from '../../api.js'
import { session, saveSession } from '../../session.js'
import { isoDate } from '../../format.js'

// The salesman profile carries salesId (the employee id visit bodies need) and the tax settings.
export async function getProfile() {
  if (session.profile?.salesId) return session.profile
  const p = await api.get('/mobile/salesman/profile')
  if (!p) throw new ApiError('Profil penjual belum lengkap: grup penjualan belum diatur di kantor.')
  saveSession({ profile: p })
  return p
}

export const isToday = (d) => !!d && isoDate(d) === isoDate()

// Reasons: V kunjungan, NV tidak berkunjung, USV di luar rute, NO tidak ada order (web MobileReason.vue).
export async function getReasons() {
  return rows(await api.get('/mobile/visitorder/reason')).filter((r) => r.isActive !== false)
}

// Today's route: visit orders dated today, their customers, and today's visit logs keyed by customer.
export async function getTodayRoute() {
  const [orders, customers, logs] = await Promise.all([
    api.get('/mobile/visitorder').then(rows),
    api.get('/mobile/visitorder/customer').then(rows),
    api.get('/mobile/visitorder/log').then(rows)
  ])
  const voCodes = new Set(orders.filter((o) => isToday(o.date)).map((o) => o.code))
  const todayLogs = logs.filter((l) => isToday(l.date))
  const logOf = Object.fromEntries(todayLogs.map((l) => [l.custCode, l]))
  const planned = customers.filter((c) => voCodes.has(c.code)).map((c) => ({ ...c, log: logOf[c.custCode] }))
  const plannedCodes = new Set(planned.map((c) => c.custCode))
  return { voCode: [...voCodes][0] ?? null, planned, extra: todayLogs.filter((l) => !plannedCodes.has(l.custCode)) }
}

// Status pill for a visit log: done, not visited, or still to do.
export const visitPill = (log) =>
  !log ? { text: 'Belum', cls: 'pill--wait' } : log.visited === false ? { text: 'Tidak', cls: 'pill--off' } : { text: 'Selesai', cls: 'pill--done' }

// Customer row with typeId (promo subjects) and paymentTermId; mobile-created customers ('-' codes) only exist in /customer/mobile.
export async function getCustomer(code) {
  const erp = rows(await api.get('/mobile/customer/lists', { filters: [{ field: 'Code', operator: 'eq', keyword: code }] }))[0]
  if (erp) return erp
  return rows(await api.get('/mobile/customer/mobile', { search: code })).find((c) => c.code === code) ?? { code, name: code }
}

// A month as [first, last] yyyy-MM-dd for history ranges; `month` is "yyyy-MM".
export function monthRange(month) {
  const [y, m] = month.split('-').map(Number)
  return [isoDate(new Date(y, m - 1, 1)), isoDate(new Date(y, m, 0))]
}
export const thisMonth = () => isoDate().slice(0, 7)

// Area lineage is the initials path "JABAR\BDG\CBD" (AreaService); it becomes areaId1..5 for the chosen area.
export function areaIds(area, all) {
  const out = {}
  if (!area) return out
  const path = (area.lineage || area.initial || '').split('\\').filter(Boolean)
  path.slice(0, 5).forEach((ini, i) => { out[`areaId${i + 1}`] = all.find((a) => a.initial === ini)?.id ?? null })
  out[`areaId${Math.min(area.deep || path.length || 1, 5)}`] = area.id
  return out
}

// Several codes made in one tap must not collide: clientCode's last 2 chars are random, so replace them with an index.
export const indexedCode = (base, i) => base.slice(0, 15) + String(i).padStart(2, '0')
