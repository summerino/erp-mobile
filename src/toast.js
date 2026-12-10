import { reactive } from 'vue'

export const toast = reactive({ text: '', error: false })
let timer
export function notify(text, error = false) {
  Object.assign(toast, { text: String(text ?? ''), error })
  clearTimeout(timer)
  timer = setTimeout(() => (toast.text = ''), error ? 5000 : 3000)
}
