<template>
  <div class="tabs" role="tablist">
    <button role="tab" :aria-selected="tab === 'open'" @click="tab = 'open'">Menunggu</button>
    <button role="tab" :aria-selected="tab === 'log'" @click="tab = 'log'">Riwayat</button>
  </div>
  <main class="page stack">
    <div class="row">
      <input v-model="search" class="input" type="search" placeholder="Cari kode atau nama" @keyup.enter="load" />
      <input v-if="tab === 'log'" v-model="day" class="input" type="date" style="width: auto" @change="load" />
    </div>
    <Loading v-if="busy" />
    <div v-else-if="error" class="notice notice--error">{{ error }} <button class="btn btn--text" @click="load">Coba lagi</button></div>
    <div v-else-if="!docs.length" class="empty">{{ tab === 'open' ? 'Tidak ada dokumen menunggu.' : 'Belum ada riwayat.' }}</div>
    <DocList v-else :docs="docs" @open="open" />
  </main>

  <Sheet :open="!!detail" :title="detail?.code" @close="detail = null">
    <p class="small muted">{{ detail?.title }} · {{ detail?.meta }}</p>
    <Loading v-if="detailBusy" />
    <p v-else-if="detailError" class="notice notice--error">{{ detailError }}</p>
    <p v-else-if="!detailLines.length" class="empty">Tidak ada rincian.</p>
    <div v-else class="list">
      <div v-for="(l, i) in detailLines" :key="i" class="item">
        <div class="item__main">
          <p class="item__code">{{ l.name }}</p>
          <p class="item__meta">{{ l.aLabel }} {{ num(l.a) }} {{ l.unit }}</p>
        </div>
        <div class="item__end"><p class="label muted">{{ l.bLabel }}</p><p class="title">{{ num(l.b) }}</p></div>
      </div>
    </div>
  </Sheet>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import Loading from '../../components/Loading.vue'
import Sheet from '../../components/Sheet.vue'
import DocList from './components/DocList.vue'
import { kinds } from './kinds.js'
import { num } from '../../format.js'

const props = defineProps({ kind: { type: String, required: true } })
const k = kinds[props.kind]
const router = useRouter()
const tab = ref('open')
const search = ref('')
const day = ref('')
const docs = ref([])
const busy = ref(true)
const error = ref('')
const detail = ref(null)
const detailLines = ref([])
const detailBusy = ref(false)
const detailError = ref('')
let seq = 0 // drop stale responses when the tab flips mid-request

async function load() {
  const my = ++seq
  busy.value = true
  error.value = ''
  try {
    const r = await k[tab.value]({ search: search.value, date: day.value })
    if (my !== seq) return
    docs.value = r
  } catch (e) {
    if (my !== seq) return
    docs.value = []
    error.value = e.message
  } finally {
    if (my === seq) busy.value = false
  }
}

async function open(d) {
  if (tab.value === 'open') return router.push({ path: `/g/${props.kind}/${encodeURIComponent(d.ref.code)}`, query: d.ref.query })
  detail.value = d
  detailLines.value = []
  detailError.value = ''
  detailBusy.value = true
  try { detailLines.value = await k.logLines(d.row) } catch (e) { detailError.value = e.message } finally { detailBusy.value = false }
}

watch(tab, load)
onMounted(load)
</script>
