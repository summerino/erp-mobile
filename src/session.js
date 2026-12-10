import { reactive } from 'vue'

// role: 'sales' | 'warehouse' | 'customer'. The API never returns the role; it is the login type the user chose.
const KEY = 'laras.session'
const empty = { token: '', role: '', exp: 0, username: '', profile: null }
const read = () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null')
    return s && s.exp * 1000 > Date.now() ? s : { ...empty }
  } catch {
    return { ...empty }
  }
}

export const session = reactive(read())
export const isSignedIn = () => !!session.token && session.exp * 1000 > Date.now()

export function saveSession(data) {
  Object.assign(session, data)
  try { localStorage.setItem(KEY, JSON.stringify(session)) } catch {}
}

export function clearSession() {
  Object.assign(session, { ...empty })
  try { localStorage.removeItem(KEY) } catch {}
}
