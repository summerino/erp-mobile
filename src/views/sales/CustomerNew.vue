<template>
  <main class="page stack">
    <template v-if="saved">
      <section class="card stack">
        <p class="label muted">Pelanggan terdaftar</p>
        <p class="headline">{{ form.name }}</p>
        <p class="small muted">Kode {{ saved }}. Kantor perlu menyetujui sebelum menjadi pelanggan tetap.</p>
      </section>
      <div class="s-dock s-dock--edge">
        <RouterLink :to="`/s/kunjungan/${encodeURIComponent(saved)}`" replace class="btn btn--lg btn--block">Mulai kunjungan</RouterLink>
        <RouterLink to="/s/pelanggan" replace class="btn btn--text btn--block">Kembali ke daftar pelanggan</RouterLink>
      </div>
    </template>

    <form v-else class="stack" @submit.prevent="save">
      <section class="card stack">
        <label class="field"><span>Nama toko *</span><input v-model.trim="form.name" class="input" maxlength="50" required @blur="fillInitial" /></label>
        <label class="field"><span>Inisial *</span><input v-model.trim="form.initial" class="input" maxlength="20" required /></label>
        <label class="field">
          <span>Tipe pelanggan</span>
          <select v-model="form.typeId" class="input">
            <option :value="null">–</option>
            <option v-for="t in types" :key="t.id" :value="t.id">{{ t.name }}</option>
          </select>
        </label>
        <label class="field"><span>Kontak</span><input v-model.trim="form.contactPerson" class="input" maxlength="50" autocomplete="name" /></label>
        <label class="field"><span>Telepon *</span><input v-model.trim="form.phone" class="input" type="tel" maxlength="30" required autocomplete="tel" /></label>
      </section>

      <section class="card stack">
        <label class="field"><span>Nama alamat *</span><input v-model.trim="form.initialAddress" class="input" maxlength="20" required placeholder="mis. Toko utama" /></label>
        <label class="field"><span>Alamat *</span><textarea v-model.trim="form.address1" class="input" maxlength="100" required></textarea></label>
        <label class="field"><span>Alamat (lanjutan)</span><input v-model.trim="form.address2" class="input" maxlength="100" /></label>
        <label class="field">
          <span>Wilayah</span>
          <select v-model="areaId" class="input">
            <option :value="null">–</option>
            <option v-for="a in areas" :key="a.id" :value="a.id">{{ ' '.repeat((a.deep || 1) - 1) }}{{ a.name }}</option>
          </select>
        </label>
        <div class="between">
          <p class="small muted">{{ pos.lat ? `Lokasi ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}` : 'Lokasi belum didapat' }}</p>
          <button type="button" class="btn btn--text" @click="locate">Ambil lokasi</button>
        </div>
      </section>

      <div class="s-dock s-dock--edge">
        <button class="btn btn--lg btn--block" :disabled="busy">{{ busy ? 'Menyimpan…' : 'Simpan pelanggan' }}</button>
      </div>
    </form>
  </main>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { api, rows, ensureSaved, clientCode, currentPosition } from '../../api.js'
import { notify } from '../../toast.js'
import { areaIds } from './sales.js'

const form = reactive({ name: '', initial: '', typeId: null, contactPerson: '', phone: '', initialAddress: 'Utama', address1: '', address2: '', fax: '' })
const types = ref([])
const areas = ref([])
const areaId = ref(null)
const pos = reactive({ lat: 0, lng: 0 })
const busy = ref(false)
const saved = ref('')

const fillInitial = () => { if (!form.initial) form.initial = form.name.toUpperCase().slice(0, 20) }
const locate = async () => Object.assign(pos, await currentPosition())

onMounted(() => {
  locate()
  api.get('/mobile/customer/type').then((r) => (types.value = rows(r).filter((t) => t.isActive !== false)), () => {})
  api.get('/mobile/customer/area', { sorts: [{ field: 'Lineage', direction: 'asc' }] }).then((r) => (areas.value = rows(r).filter((a) => a.isActive !== false)), () => {})
})

async function save() {
  fillInitial()
  busy.value = true
  try {
    // Codes with '-' mark mobile-made customers; the visit save resolves them to the ERP code after approval.
    const code = clientCode('MC')
    const area = areas.value.find((a) => a.id === areaId.value)
    ensureSaved(await api.post('/mobile/customer/add', { ...form, code, ...areaIds(area, areas.value), lat: pos.lat || null, lng: pos.lng || null }))
    saved.value = code
    notify('Pelanggan baru tersimpan.')
  } catch (e) {
    notify(e.message, true)
  } finally {
    busy.value = false
  }
}
</script>
