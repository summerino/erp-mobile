<template>
  <main class="page stack" style="padding-bottom: 120px">
    <section v-if="done" class="card stack" style="text-align: center">
      <p class="headline">Berhasil disimpan</p>
      <p class="muted">{{ k.title }} · {{ code }}</p>
      <button class="btn btn--lg btn--block" @click="router.replace(`/g/${kind}`)">Selesai</button>
    </section>

    <template v-else>
      <section class="card">
        <p class="label muted">{{ k.title }}</p>
        <p class="headline">{{ code }}</p>
        <p v-if="route.query.t" class="muted">{{ route.query.t }}</p>
      </section>

      <Loading v-if="busy" />
      <div v-else-if="error" class="notice notice--error">{{ error }} <button class="btn btn--text" @click="load">Coba lagi</button></div>
      <div v-else-if="!lines.length" class="empty">Tidak ada barang untuk diproses.</div>
      <template v-else>
        <div class="section">
          <span class="label">{{ lines.length }} barang</span>
          <button class="btn btn--text" @click="fillAll">Semua sesuai</button>
        </div>
        <div class="list">
          <div v-for="l in lines" :key="l.key" class="item" style="flex-wrap: wrap; cursor: default">
            <div class="item__main" style="flex-basis: 100%">
              <p class="item__code">{{ l.name }}</p>
              <p class="item__meta">{{ k.orderedLabel }} {{ num(l.ordered) }} {{ l.unit }}<template v-if="l.sku"> · {{ l.sku }}</template></p>
            </div>
            <Stepper v-model="l.qty" :step="1" class="step" />
            <span v-if="l.qty > l.ordered" class="small brick">Melebihi {{ k.orderedLabel.toLowerCase() }}</span>
          </div>
        </div>

        <section class="card stack">
          <h2 class="title">Tanda tangan</h2>
          <SignaturePad v-model="signature" />
        </section>
      </template>
    </template>
  </main>

  <div v-if="!done && lines.length" class="bar">
    <button class="btn btn--lg btn--block" :disabled="!ready" @click="confirming = true">{{ k.verb }} ({{ num(totalQty) }})</button>
  </div>

  <Sheet :open="confirming" title="Konfirmasi" @close="confirming = false">
    <p>{{ k.verb }} {{ filled }} barang, total {{ num(totalQty) }}. Data tidak dapat diubah setelah disimpan.</p>
    <p v-if="over" class="notice">Ada barang yang melebihi {{ k.orderedLabel.toLowerCase() }}.</p>
    <img v-if="signature" class="sigprev" :src="'data:image/png;base64,' + signature" alt="Tanda tangan" />
    <button class="btn btn--lg btn--block" :disabled="saving" @click="submit">{{ saving ? 'Menyimpan…' : 'Ya, simpan' }}</button>
  </Sheet>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Loading from '../../components/Loading.vue'
import Sheet from '../../components/Sheet.vue'
import Stepper from '../../components/Stepper.vue'
import SignaturePad from './components/SignaturePad.vue'
import { api, ensureSaved } from '../../api.js'
import { kinds } from './kinds.js'
import { notify } from '../../toast.js'
import { num } from '../../format.js'

const props = defineProps({ kind: { type: String, required: true } })
const k = kinds[props.kind]
const route = useRoute()
const router = useRouter()
const code = route.params.code
const doc = { code, query: route.query }

const lines = ref([])
const signature = ref('')
const busy = ref(true)
const error = ref('')
const confirming = ref(false)
const saving = ref(false)
const done = ref(false)

const filled = computed(() => lines.value.filter((l) => l.qty > 0).length)
const totalQty = computed(() => lines.value.reduce((s, l) => s + l.qty, 0))
const over = computed(() => lines.value.some((l) => l.qty > l.ordered))
const ready = computed(() => filled.value > 0 && !!signature.value)

async function load() {
  busy.value = true
  error.value = ''
  try { lines.value = (await k.lines(doc)).map((l) => ({ ...l, qty: 0 })) } catch (e) { error.value = e.message } finally { busy.value = false }
}
const fillAll = () => lines.value.forEach((l) => (l.qty = l.ordered))

async function submit() {
  if (saving.value) return
  saving.value = true
  try {
    const { url, body } = k.save(doc, lines.value, signature.value)
    ensureSaved(await api.post(url, body))
    confirming.value = false
    done.value = true
  } catch (e) {
    notify(e.message, true)
  } finally {
    saving.value = false
  }
}
onMounted(load)
</script>

<style scoped>
.bar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 20; padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); background: var(--ground); border-top: 1px solid var(--rule-strong); }
.bar .btn { max-width: 688px; margin: 0 auto; display: flex; }
.step :deep(button) { width: 56px; min-height: 56px; font-size: 26px; }
.step :deep(input) { width: 88px; font-size: 20px; font-weight: 700; }
.sigprev { max-width: 100%; border: 1px solid var(--rule-strong); }
</style>
