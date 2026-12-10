<template>
  <form class="page stack" @submit.prevent="save">
    <div class="s-two">
      <label class="field"><span>Tanggal</span><input v-model="day" class="input" type="date" :min="isoDate()" required /></label>
      <label class="field">
        <span>Wilayah</span>
        <select v-model="areaId" class="input">
          <option :value="null">–</option>
          <option v-for="a in areas" :key="a.id" :value="a.id">{{ ' '.repeat((a.deep || 1) - 1) }}{{ a.name }}</option>
        </select>
      </label>
    </div>

    <div v-if="lines.length" class="list">
      <div v-for="(l, i) in lines" :key="l.item.id" class="line">
        <div class="between">
          <div class="grow">
            <p class="item__code">{{ l.item.name }}</p>
            <p class="item__meta">{{ l.item.initial }} · stok gudang {{ num(l.item.sellQtyAvailable) }} {{ l.item.uomSellName }}</p>
          </div>
          <button class="btn btn--text btn--error" type="button" @click="lines.splice(i, 1)">Hapus</button>
        </div>
        <div class="row"><Stepper v-model="l.qty" :min="1" /><span class="small muted">{{ l.item.uomSellName }}</span></div>
      </div>
    </div>
    <p v-else class="empty">Belum ada barang.</p>
    <button class="btn btn--secondary btn--block btn--lg" type="button" @click="pickerOpen = true">+ Tambah barang</button>

    <div class="s-dock s-dock--edge">
      <button class="btn btn--lg btn--block" :disabled="busy || !lines.length">{{ busy ? 'Mengirim…' : `Kirim permintaan · ${lines.length} barang` }}</button>
    </div>

    <Sheet :open="pickerOpen" title="Tambah barang" @close="pickerOpen = false">
      <input v-model="q" class="input" type="search" placeholder="Cari nama atau kode barang" aria-label="Cari barang" />
      <div class="list">
        <button v-for="it in hits" :key="it.id" type="button" class="item" @click="add(it)">
          <div class="item__main">
            <p class="item__code">{{ it.name }}</p>
            <p class="item__meta">{{ it.initial }} · stok {{ num(it.sellQtyAvailable) }} {{ it.uomSellName }}</p>
          </div>
        </button>
        <p v-if="!hits.length" class="empty">Barang tidak ditemukan.</p>
      </div>
    </Sheet>
  </form>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import Sheet from '../../components/Sheet.vue'
import Stepper from '../../components/Stepper.vue'
import { api, rows, ensureSaved } from '../../api.js'
import { num, isoDate } from '../../format.js'
import { notify } from '../../toast.js'
import { getProfile, areaIds } from './sales.js'

const router = useRouter()
const day = ref(isoDate())
const areaId = ref(null)
const areas = ref([])
const items = ref([])
const lines = reactive([])
const q = ref('')
const pickerOpen = ref(false)
const busy = ref(false)

const hits = computed(() => {
  const s = q.value.trim().toLowerCase()
  return items.value.filter((i) => !s || `${i.name} ${i.initial}`.toLowerCase().includes(s)).slice(0, 50)
})
function add(it) {
  const l = lines.find((x) => x.item.id === it.id)
  if (l) l.qty += 1
  else lines.push({ item: it, qty: 1 })
  pickerOpen.value = false
  q.value = ''
}

onMounted(() => {
  api.get('/mobile/item').then((r) => (items.value = rows(r).filter((i) => i.isActive !== false)), (e) => notify(e.message, true))
  api.get('/mobile/customer/area', { sorts: [{ field: 'Lineage', direction: 'asc' }] }).then((r) => (areas.value = rows(r).filter((a) => a.isActive !== false)), () => {})
})

async function save() {
  busy.value = true
  try {
    const p = await getProfile()
    const area = areas.value.find((a) => a.id === areaId.value)
    // salesmanId must be sent: without it the request saves under 0 and never shows in this list (contract bug 16).
    const r = ensureSaved(await api.post('/mobile/itemrequest', {
      date: day.value, salesmanId: p.salesId, ...areaIds(area, areas.value),
      itemDetails: lines.map((l) => ({ itemId: l.item.id, unitId: l.item.uomSellId, qty: l.qty }))
    }))
    notify(`Permintaan ${r.data ?? ''} terkirim.`)
    router.replace('/s/stok')
  } catch (e) {
    notify(e.message, true)
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.line { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; padding: 12px 16px; }
</style>
