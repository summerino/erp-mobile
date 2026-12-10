<template>
  <main class="login">
    <header class="brand">
      <LarasMark :size="56" />
      <div>
        <p class="wordmark">LARAS</p>
        <p class="tagline">Selaras · Lapangan</p>
      </div>
    </header>

    <form class="card stack" @submit.prevent="submit" novalidate>
      <div>
        <h1 class="display">Masuk</h1>
        <p class="small muted">Pilih peran Anda, lalu masuk dengan akun seluler.</p>
      </div>

      <div class="roles" role="radiogroup" aria-label="Peran">
        <button v-for="r in roleList" :key="r.id" type="button" role="radio" :aria-checked="role === r.id" :class="{ on: role === r.id }" @click="role = r.id">
          <span class="roles__code">{{ r.code }}</span>
          <span>{{ r.label }}</span>
        </button>
      </div>

      <label class="field">
        <span>Nama pengguna</span>
        <input v-model.trim="username" class="input" autocomplete="username" autocapitalize="off" required />
      </label>
      <label class="field">
        <span>Kata sandi</span>
        <input v-model="password" class="input" type="password" autocomplete="current-password" required />
      </label>

      <p v-if="error" class="notice notice--error" role="alert">{{ error }}</p>
      <p v-else-if="route.query.expired" class="notice">Sesi berakhir. Silakan masuk kembali.</p>

      <button class="btn btn--lg btn--block" :disabled="busy">{{ busy ? 'Memeriksa…' : 'Masuk' }}</button>

      <details v-if="demo" class="small muted">
        <summary>Akun demo</summary>
        <p>Penjual: <b>{{ demo.sales }}</b> · Gudang: <b>{{ demo.warehouse }}</b> · Pelanggan: <b>{{ demo.customer }}</b>. Kata sandi: <b>{{ demo.password }}</b>.</p>
        <button type="button" class="btn btn--text" @click="fillDemo">Isi akun demo {{ roleList.find((r) => r.id === role).label.toLowerCase() }}</button>
      </details>
    </form>
  </main>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import LarasMark from '../components/LarasMark.vue'
import { api, ApiError } from '../api.js'
import { saveSession } from '../session.js'

const roleList = [
  { id: 'sales', label: 'Penjual', code: 'PJ' },
  { id: 'warehouse', label: 'Gudang', code: 'GD' },
  { id: 'customer', label: 'Pelanggan', code: 'PL' }
]
const route = useRoute()
const router = useRouter()
const role = ref('sales')
const username = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)

// Public demo accounts, shown only when the build sets VITE_DEMO_PASSWORD.
const demo = import.meta.env.VITE_DEMO_PASSWORD
  ? {
      sales: import.meta.env.VITE_DEMO_SALES || 'penjual@erp.dev',
      warehouse: import.meta.env.VITE_DEMO_WAREHOUSE || 'gudang@erp.dev',
      customer: import.meta.env.VITE_DEMO_CUSTOMER || 'pelanggan@erp.dev',
      password: import.meta.env.VITE_DEMO_PASSWORD
    }
  : null
const fillDemo = () => { username.value = demo[role.value]; password.value = demo.password }

async function submit() {
  error.value = ''
  if (!username.value || !password.value) { error.value = 'Nama pengguna dan kata sandi wajib diisi.'; return }
  busy.value = true
  try {
    const r = role.value === 'customer'
      ? await api.post('/mobile-customer-auth/login', { username: username.value, password: password.value })
      : await api.post('/mobile-auth/login', { username: username.value, password: password.value, type: role.value === 'sales' ? 2 : 4 })
    if (!r?.success) throw new ApiError(r?.message || 'Gagal masuk.')
    saveSession({ token: r.accessToken, exp: r.expToken, role: role.value, username: username.value, profile: null })
    router.replace('/')
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.login { min-height: 100vh; padding: 32px 16px; max-width: 480px; margin: 0 auto; display: grid; align-content: center; gap: 24px; }
.brand { display: flex; align-items: center; gap: 16px; }
.wordmark { font-size: 30px; font-weight: 800; letter-spacing: 0.02em; line-height: 1; color: var(--primary); }
.tagline { font-size: 11px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: var(--secondary); margin-top: 6px; }
.roles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.roles button {
  display: grid; justify-items: center; gap: 6px; padding: 12px 4px; cursor: pointer;
  background: var(--surface); border: 1px solid var(--rule-strong); font-weight: 700; font-size: 13px;
}
.roles__code { display: grid; place-items: center; width: 32px; height: 32px; border: 1px solid var(--primary); color: var(--primary); font-size: 11px; font-weight: 800; letter-spacing: 0.04em; }
.roles button.on { border-color: var(--primary); box-shadow: inset 0 0 0 1px var(--primary); background: var(--row-active); }
.roles button.on .roles__code { background: var(--primary); color: var(--surface); }
summary { cursor: pointer; font-weight: 700; color: var(--primary); }
</style>
