<template>
  <form class="page stack" @submit.prevent="save">
    <p v-if="existsToday" class="notice">Biaya hari ini sudah pernah dicatat. Simpan lagi hanya untuk biaya tambahan.</p>
    <label class="field"><span>Tanggal</span><input v-model="day" class="input" type="date" :max="isoDate()" required /></label>

    <section v-for="(l, i) in lines" :key="i" class="card stack">
      <div class="between">
        <h2 class="label muted">Biaya {{ i + 1 }}</h2>
        <button v-if="lines.length > 1" class="btn btn--text btn--error" type="button" @click="lines.splice(i, 1)">Hapus</button>
      </div>
      <label class="field">
        <span>Jenis biaya *</span>
        <select v-model="l.coaCode" class="input" required>
          <option value="" disabled>Pilih jenis</option>
          <option v-for="c in coas" :key="c.code" :value="c.code">{{ c.name }}</option>
        </select>
      </label>
      <label class="field"><span>Jumlah (Rp) *</span><input v-model.number="l.amount" class="input" type="number" inputmode="numeric" min="1" required /></label>
      <label class="field"><span>Keterangan</span><input v-model.trim="l.notes" class="input" maxlength="250" /></label>
    </section>
    <button class="btn btn--secondary btn--block" type="button" @click="lines.push(blank())">+ Tambah baris biaya</button>

    <section class="card stack">
      <h2 class="label muted">Foto nota *</h2>
      <div v-for="(im, i) in images" :key="im" class="between">
        <img :src="imageUrl(im)" alt="Foto nota" class="thumb" />
        <button class="btn btn--text btn--error" type="button" @click="images.splice(i, 1)">Hapus</button>
      </div>
      <PhotoInput :key="images.length" folder="cost" :label="images.length ? 'Tambah foto nota' : 'Ambil foto nota'" @update:model-value="(p) => p && images.push(p)" />
    </section>

    <div class="s-dock s-dock--edge">
      <button class="btn btn--lg btn--block" :disabled="busy">{{ busy ? 'Menyimpan…' : `Simpan biaya · ${rp(total)}` }}</button>
    </div>
  </form>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PhotoInput from './PhotoInput.vue'
import { api, rows, ensureSaved, imageUrl } from '../../api.js'
import { rp, isoDate } from '../../format.js'
import { notify } from '../../toast.js'

const router = useRouter()
const blank = () => ({ coaCode: '', amount: null, notes: '' })
const day = ref(isoDate())
const lines = reactive([blank()])
const images = reactive([])
const coas = ref([])
const existsToday = ref(false)
const busy = ref(false)
const total = computed(() => lines.reduce((s, l) => s + (Number(l.amount) || 0), 0))

onMounted(() => {
  api.get('/mobile/cost/coa').then((r) => (coas.value = rows(r).filter((c) => c.isActive !== false)), (e) => notify(e.message, true))
  api.get('/mobile/cost/today', { date: isoDate() }).then((r) => (existsToday.value = !!r?.exist), () => {})
})

async function save() {
  if (!images.length) return notify('Lampirkan minimal satu foto nota.', true)
  busy.value = true
  try {
    ensureSaved(await api.post('/mobile/cost', {
      date: day.value, currCode: 'IDR', cashBankCode: null,
      costDetails: lines.map((l) => ({ coaCode: l.coaCode, amount: Number(l.amount), notes: l.notes || null })),
      costImages: images.map((image) => ({ image }))
    }))
    notify('Biaya tersimpan dan menunggu persetujuan.')
    router.replace('/s/biaya')
  } catch (e) {
    notify(e.message, true)
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.thumb { width: 96px; height: 72px; object-fit: cover; background: var(--rule); }
</style>
