<template>
  <main class="page stack">
    <section class="card stack">
      <div class="row">
        <span class="avatar" aria-hidden="true">{{ initials }}</span>
        <div class="grow">
          <p class="title ellipsis">{{ name }}</p>
          <p class="small muted ellipsis">{{ roleLabel }} · {{ session.username }}</p>
        </div>
      </div>
      <p v-if="detail" class="small muted">{{ detail }}</p>
    </section>

    <form class="card stack" @submit.prevent="changePassword">
      <h2 class="title">Ubah kata sandi</h2>
      <label class="field"><span>Kata sandi lama</span><input v-model="pw.oldPassword" class="input" type="password" autocomplete="current-password" /></label>
      <label class="field"><span>Kata sandi baru</span><input v-model="pw.newPassword" class="input" type="password" autocomplete="new-password" /></label>
      <label class="field"><span>Ulangi kata sandi baru</span><input v-model="pw.confirmPassword" class="input" type="password" autocomplete="new-password" /></label>
      <button class="btn" :disabled="busy">Simpan kata sandi</button>
    </form>

    <button class="btn btn--error btn--block" :disabled="busy" @click="logout">Keluar</button>
  </main>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, ensureSaved } from '../api.js'
import { session, clearSession, saveSession } from '../session.js'
import { notify } from '../toast.js'

const router = useRouter()
const busy = ref(false)
const pw = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' })
const roleLabel = { sales: 'Penjual', warehouse: 'Gudang', customer: 'Pelanggan' }[session.role]
const authBase = session.role === 'customer' ? '/mobile-customer-auth' : '/mobile-auth'
const profileUrl = { sales: '/mobile/salesman/profile', warehouse: '/mobile/warehouseprofile/profile', customer: '/mobile/customertransaction/profile' }[session.role]

const name = computed(() => {
  const p = session.profile
  return p?.salesName || p?.warehouseEmployeeName || p?.name || session.username
})
const initials = computed(() => name.value.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase())
const detail = computed(() => {
  const p = session.profile
  if (!p) return ''
  if (session.role === 'sales') return `Grup ${p.salesGroup ?? '–'}`
  if (session.role === 'warehouse') return `Gudang ${p.warehouseCode ?? '–'}`
  return [p.code, p.address1].filter(Boolean).join(' · ')
})

onMounted(async () => {
  if (session.profile) return
  try { saveSession({ profile: await api.get(profileUrl) }) } catch {}
})

async function changePassword() {
  if (!pw.oldPassword || !pw.newPassword) return notify('Isi kata sandi lama dan baru.', true)
  if (pw.newPassword !== pw.confirmPassword) return notify('Kata sandi baru tidak sama.', true)
  busy.value = true
  try {
    const r = ensureSaved(await api.post(`${authBase}/change-password`, { ...pw, type: session.role === 'warehouse' ? 4 : 2 }))
    notify(r.message || 'Kata sandi berhasil diubah.')
    Object.assign(pw, { oldPassword: '', newPassword: '', confirmPassword: '' })
  } catch (e) {
    notify(e.message, true)
  } finally {
    busy.value = false
  }
}

async function logout() {
  busy.value = true
  // Logout frees the one-session lock on the server; sign out locally even if the call fails.
  try { await api.post(`${authBase}/logout`) } catch {}
  clearSession()
  router.replace({ name: 'login' })
}
</script>

<style scoped>
.avatar { display: grid; place-items: center; width: 44px; height: 44px; flex: none; background: var(--primary); color: var(--surface); font-size: 13px; font-weight: 800; }
</style>
