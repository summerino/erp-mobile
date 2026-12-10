import { onMounted, ref } from 'vue'
import { api, rows } from '../../api.js'
import { session, saveSession } from '../../session.js'

// Customer profile ({code,initial,name,address1,address2}); orders need its code.
export async function ensureProfile() {
  if (!session.profile?.code) saveSession({ profile: await api.get('/mobile/customertransaction/profile') })
  return session.profile
}

// Runs fn on mount; reload() reruns it. error is an Indonesian message from the API layer.
export function useAsync(fn) {
  const data = ref(null)
  const loading = ref(true)
  const error = ref('')
  const reload = async () => {
    loading.value = true
    error.value = ''
    try { data.value = await fn() } catch (e) { error.value = e.message } finally { loading.value = false }
  }
  onMounted(reload)
  return { data, loading, error, reload }
}

// Invoice status pill (84px): Lunas / Sebagian / Belum.
export const invoiceClass = (s) => ({ Lunas: 'pill--done', Sebagian: '', Belum: 'pill--wait' })[s] ?? 'pill--off'
// Sales order marks. Unknown marks show as-is.
const marks = { A: ['Aktif', 'pill--wait'], PS: ['Sebagian', ''], CMP: ['Selesai', 'pill--done'], CLS: ['Selesai', 'pill--done'], V: ['Batal', 'pill--off'] }
export const orderMark = (m) => marks[m] ?? [m || '–', 'pill--off']
export const applyToLabel = (a) => ({ 1: 'Semua pelanggan', 2: 'Pelanggan tertentu', 3: 'Tipe pelanggan' })[a] ?? 'Promo'

// Paged list over a {count,data} endpoint. params() is read on every reset, so tab changes can swap filters.
export function usePaged(path, params = () => ({}), take = 20) {
  const items = ref([])
  const loading = ref(true)
  const error = ref('')
  const more = ref(false)
  let seq = 0
  const fetch = async (reset) => {
    const mine = ++seq
    loading.value = true
    error.value = ''
    try {
      const r = rows(await api.get(path, { ...params(), skip: reset ? 0 : items.value.length, take }))
      if (mine !== seq) return
      items.value = reset ? r : items.value.concat(r)
      more.value = r.length === take
    } catch (e) {
      if (mine === seq) error.value = e.message
    } finally {
      if (mine === seq) loading.value = false
    }
  }
  const reset = () => fetch(true)
  onMounted(reset)
  return { items, loading, error, more, reset, next: () => fetch(false) }
}
