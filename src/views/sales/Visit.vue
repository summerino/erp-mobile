<template>
  <main class="page stack">
    <ol class="s-steps" aria-label="Langkah kunjungan">
      <li v-for="(s, i) in STEPS" :key="s" :class="{ on: i === v.step, done: i < v.step }" :aria-current="i === v.step ? 'step' : undefined">{{ i + 1 }} {{ s }}</li>
    </ol>

    <section class="card">
      <p class="item__code">{{ cust?.name || custCode }}</p>
      <p class="item__meta">{{ custCode }} · {{ cust?.address1 || cust?.address || 'Alamat belum ada' }}</p>
      <p class="small"><span :class="v.scheduled ? 'muted' : 's-tag'">{{ v.scheduled ? 'Terjadwal di rute' : 'Di luar rute' }}</span>
        <template v-if="cust?.phone"> · <a :href="`tel:${cust.phone}`">{{ cust.phone }}</a></template></p>
    </section>

    <p v-if="resumed" class="notice between">
      <span>Melanjutkan kunjungan yang belum selesai.</span>
      <button class="btn btn--text" type="button" @click="discard">Mulai ulang</button>
    </p>

    <Loading v-if="!ready && !failed" text="Menyiapkan data kunjungan…" />
    <p v-else-if="failed" class="notice notice--error">{{ failed }}</p>

    <!-- 1. Check-in -->
    <template v-else-if="v.step === 0">
      <section v-if="!v.scheduled && reasonsOf('USV').length" class="card stack">
        <h2 class="label muted">Alasan di luar rute *</h2>
        <div class="s-chips">
          <button v-for="r in reasonsOf('USV')" :key="r.id" type="button" class="s-chip" :aria-pressed="v.unscheduledVisitReasonId === r.id" @click="v.unscheduledVisitReasonId = r.id">{{ r.name }}</button>
        </div>
      </section>
      <section v-if="reasonsOf('V').length" class="card stack">
        <h2 class="label muted">Tujuan kunjungan</h2>
        <div class="s-chips">
          <button v-for="r in reasonsOf('V')" :key="r.id" type="button" class="s-chip" :aria-pressed="v.visitReasons.includes(r.id)" @click="toggle(v.visitReasons, r.id)">{{ r.name }}</button>
        </div>
      </section>
      <section class="card stack">
        <h2 class="label muted">Foto toko</h2>
        <PhotoInput v-model="v.image" folder="visit" label="Foto toko (opsional)" />
      </section>
      <div class="s-dock s-dock--edge">
        <button class="btn btn--lg btn--block" type="button" :disabled="busy" @click="checkIn">{{ busy ? 'Mengambil lokasi…' : 'Check-in di lokasi' }}</button>
        <button class="btn btn--text btn--block" type="button" :disabled="busy" @click="noVisitOpen = true">Tidak bisa berkunjung</button>
      </div>
    </template>

    <!-- 2. Order -->
    <template v-else-if="v.step === 1">
      <p class="small muted">Check-in {{ time(v.startTime) }}{{ v.lat ? '' : ' · lokasi tidak didapat' }}</p>
      <label v-if="profile?.showTaxOption" class="card between">
        <span class="title">Harga termasuk PPN</span>
        <input v-model="v.includeTax" type="checkbox" class="check" />
      </label>

      <div v-if="priced.length" class="list">
        <div v-for="(l, i) in priced" :key="l.item.id" class="line">
          <div class="between">
            <div class="grow">
              <p class="item__code">{{ l.item.name }}</p>
              <p class="item__meta">{{ rp(l.unitPrice) }} / {{ l.item.uomSellName || 'unit' }}<template v-if="l.disc"> · diskon {{ rp(l.disc) }}</template></p>
            </div>
            <p class="title num">{{ rp(l.total) }}</p>
          </div>
          <p v-for="d in l.discounts" :key="'d' + d.promoDetailId" class="s-tag">{{ d.name }} {{ d.isPercentage ? `${num(d.value)}%` : rp(d.value) }}</p>
          <p v-for="f in l.freeGoods" :key="'f' + f.promoCode + f.itemId" class="s-tag">Bonus {{ num(f.qty) }} {{ f.itemName || 'barang' }} ({{ f.promoCode }})</p>
          <div class="between">
            <Stepper v-model="v.lines[i].qty" :min="1" />
            <button class="btn btn--text btn--error" type="button" @click="v.lines.splice(i, 1)">Hapus</button>
          </div>
        </div>
      </div>
      <button class="btn btn--secondary btn--block btn--lg" type="button" @click="pickerOpen = true">+ Tambah barang</button>

      <section v-if="priced.length" class="card s-sum">
        <div><span class="muted">Diskon</span><span>{{ rp(discTotal) }}</span></div>
        <div><span class="muted">DPP</span><span>{{ rp(totals.dpp) }}</span></div>
        <div><span class="muted">PPN {{ v.includeTax ? '(termasuk)' : '' }}</span><span>{{ rp(totals.taxAmount) }}</span></div>
        <div class="s-sum__total"><span>Total</span><span>{{ rp(totals.total) }}</span></div>
      </section>
      <section v-else-if="reasonsOf('NO').length" class="card stack">
        <h2 class="label muted">Alasan tidak ada order *</h2>
        <div class="s-chips">
          <button v-for="r in reasonsOf('NO')" :key="r.id" type="button" class="s-chip" :aria-pressed="v.noOrderReasonId === r.id" @click="v.noOrderReasonId = r.id">{{ r.name }}</button>
        </div>
      </section>

      <div class="s-dock s-dock--edge">
        <button class="btn btn--lg btn--block" type="button" @click="toPayment">{{ priced.length ? `Lanjut ke penagihan · ${rp(totals.total)}` : 'Lanjut tanpa order' }}</button>
      </div>
    </template>

    <!-- 3. Payment -->
    <template v-else-if="v.step === 2">
      <label class="field">
        <span>Metode pembayaran</span>
        <select v-model="v.methodId" class="input">
          <option v-for="m in methods" :key="m.id" :value="m.id">{{ m.name }}</option>
        </select>
      </label>

      <section v-if="priced.length" class="card stack">
        <div class="between"><h2 class="label muted">Bayar order hari ini</h2><span class="small">{{ rp(totals.total) }}</span></div>
        <div class="row">
          <input v-model.number="v.orderPay" class="input grow" type="number" inputmode="numeric" min="0" :max="totals.total" aria-label="Jumlah bayar order" />
          <button class="btn btn--secondary" type="button" @click="v.orderPay = Math.round(totals.total)">Lunas</button>
        </div>
      </section>

      <div class="section"><h2 class="label muted">Faktur belum lunas</h2><span class="small muted">{{ invoices.length }}</span></div>
      <div v-if="invoices.length" class="list">
        <div v-for="inv in invoices" :key="inv.code" class="line">
          <div class="between">
            <div class="grow">
              <p class="item__code">{{ inv.code }}</p>
              <p class="item__meta">Sisa {{ rp(inv.remaining) }} · jatuh tempo {{ date(inv.dueDate) }}</p>
            </div>
            <span v-if="daysSince(inv.dueDate) > 0" class="pill pill--late">{{ daysSince(inv.dueDate) }} hari</span>
            <span v-else class="pill pill--wait">Belum JT</span>
          </div>
          <template v-if="!pay(inv).fail">
            <div class="row">
              <input v-model.number="pay(inv).amount" class="input grow" type="number" inputmode="numeric" min="0" :max="inv.remaining" :aria-label="`Jumlah bayar ${inv.code}`" />
              <button class="btn btn--secondary" type="button" @click="pay(inv).amount = Math.round(inv.remaining)">Lunas</button>
            </div>
            <button class="btn btn--text" type="button" @click="Object.assign(pay(inv), { fail: true, amount: 0 })">Gagal tagih</button>
          </template>
          <template v-else>
            <label class="field"><span>Catatan gagal tagih</span><input v-model.trim="pay(inv).notes" class="input" maxlength="250" placeholder="mis. Pemilik tidak ada" /></label>
            <button class="btn btn--text" type="button" @click="pay(inv).fail = false">Batal gagal tagih</button>
          </template>
        </div>
      </div>
      <p v-else class="empty">Tidak ada faktur yang perlu ditagih.</p>

      <div class="s-dock s-dock--edge">
        <button class="btn btn--lg btn--block" type="button" @click="toFinish">Lanjut · ditagih {{ rp(collected) }}</button>
        <button class="btn btn--text btn--block" type="button" @click="v.step = 1">Kembali ke order</button>
      </div>
    </template>

    <!-- 4. Finish -->
    <template v-else>
      <section class="card s-sum">
        <div><span class="muted">Check-in</span><span>{{ time(v.startTime) }}</span></div>
        <div><span class="muted">Tujuan</span><span>{{ v.visitReasons.map(reasonName).join(', ') || '–' }}</span></div>
        <div><span class="muted">Order</span><span>{{ priced.length ? `${priced.length} barang` : reasonName(v.noOrderReasonId) || 'Tidak ada' }}</span></div>
        <div><span class="muted">Gagal tagih</span><span>{{ failCount }} faktur</span></div>
        <div><span class="muted">Ditagih</span><span>{{ rp(collected) }}</span></div>
        <div class="s-sum__total"><span>Total order</span><span>{{ rp(totals.total) }}</span></div>
      </section>
      <div class="s-dock s-dock--edge">
        <button class="btn btn--lg btn--block" type="button" :disabled="busy" @click="submit(true)">{{ busy ? 'Menyimpan…' : 'Selesaikan kunjungan' }}</button>
        <button class="btn btn--text btn--block" type="button" :disabled="busy" @click="v.step = 2">Kembali ke penagihan</button>
      </div>
    </template>

    <Sheet :open="pickerOpen" title="Tambah barang" @close="pickerOpen = false">
      <input v-model="itemQ" class="input" type="search" placeholder="Cari nama atau kode barang" aria-label="Cari barang" />
      <div class="list">
        <button v-for="it in itemHits" :key="it.id" type="button" class="item" @click="addItem(it)">
          <div class="item__main">
            <p class="item__code">{{ it.name }}</p>
            <p class="item__meta">{{ it.initial }} · stok {{ num(it.sellQtyAvailable) }} {{ it.uomSellName }}</p>
          </div>
          <span class="item__end title">{{ rp(it.sellPrice) }}</span>
        </button>
        <p v-if="!itemHits.length" class="empty">Barang tidak ditemukan.</p>
      </div>
    </Sheet>

    <Sheet :open="noVisitOpen" title="Tidak bisa berkunjung" @close="noVisitOpen = false">
      <div class="s-chips">
        <button v-for="r in reasonsOf('NV')" :key="r.id" type="button" class="s-chip" :aria-pressed="v.noVisitReasonId === r.id" @click="v.noVisitReasonId = r.id">{{ r.name }}</button>
      </div>
      <button class="btn btn--lg btn--block btn--error" type="button" :disabled="busy || (reasonsOf('NV').length > 0 && !v.noVisitReasonId)" @click="submit(false)">Simpan: tidak berkunjung</button>
    </Sheet>
  </main>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Loading from '../../components/Loading.vue'
import Sheet from '../../components/Sheet.vue'
import Stepper from '../../components/Stepper.vue'
import PhotoInput from './PhotoInput.vue'
import { api, rows, ensureSaved, clientCode, stamp, currentPosition } from '../../api.js'
import { rp, num, date, time, daysSince } from '../../format.js'
import { notify } from '../../toast.js'
import { getProfile, getReasons, getCustomer, isToday, indexedCode } from './sales.js'
import { promosFor, priceLine, orderTotals } from './pricing.js'

const STEPS = ['Check-in', 'Order', 'Tagih', 'Selesai']
const route = useRoute()
const router = useRouter()
const custCode = route.params.cust
const KEY = `laras.visit.${custCode}`

const fresh = () => ({
  step: 0, code: clientCode('VL'), orderCode: clientCode('OR'),
  visitOrderCode: route.query.vo || null, scheduled: !!route.query.vo,
  lat: 0, lng: 0, startTime: null, image: '', visitReasons: [],
  unscheduledVisitReasonId: null, noVisitReasonId: null, noOrderReasonId: null,
  includeTax: null, lines: [], orderPay: 0, pays: {}, methodId: null
})
// The draft survives a reload or a closed tab, so a half-done visit (and its order) is never lost.
const draft = (() => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') } catch { return null } })()
const resumed = ref(!!draft)
const v = reactive(draft || fresh())
watch(v, () => { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch {} }, { deep: true })
const discard = () => { Object.assign(v, fresh()); resumed.value = false }

const ready = ref(false)
const failed = ref('')
const busy = ref(false)
const pickerOpen = ref(false)
const noVisitOpen = ref(false)
const itemQ = ref('')

const profile = ref(null)
const cust = ref(null)
const reasons = ref([])
const items = ref([])
const taxes = ref([])
const methods = ref([])
const invoices = ref([])
const promo = reactive({ headers: [], details: [], tiers: [], subjects: [] })

const reasonsOf = (type) => reasons.value.filter((r) => r.type === type)
const reasonName = (id) => reasons.value.find((r) => r.id === id)?.name ?? ''
const toggle = (arr, x) => (arr.includes(x) ? arr.splice(arr.indexOf(x), 1) : arr.push(x))
const itemById = (id) => items.value.find((i) => i.id === id)

onMounted(async () => {
  try {
    const get = (p) => api.get(p).then(rows)
    const [p, c, rs, its, tx, pm, inv, ph, pd, pt, ps, vos] = await Promise.all([
      getProfile(), getCustomer(custCode), getReasons(),
      get('/mobile/item'), get('/mobile/visitorder/tax'), get('/mobile/visitorder/paymentMethod'), get('/mobile/visitorder/salesInvoice'),
      get('/mobile/visitorder/promoHeader'), get('/mobile/visitorder/promoDetail'), get('/mobile/visitorder/promoDetailTier'), get('/mobile/visitorder/promoSubject'),
      v.visitOrderCode ? null : get('/mobile/visitorder')
    ])
    profile.value = p
    cust.value = c
    reasons.value = rs
    items.value = its.filter((i) => i.isActive !== false)
    taxes.value = tx
    methods.value = pm.filter((m) => m.isActive !== false).sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0))
    invoices.value = inv.filter((i) => i.custCode === custCode).map((i) => ({ ...i, remaining: (i.total || 0) - (i.paidAmount || 0) })).filter((i) => i.remaining > 0.5)
    for (const i of invoices.value) v.pays[i.code] ??= { amount: 0, fail: false, notes: '' }
    Object.assign(promo, { headers: ph, details: pd, tiers: pt, subjects: ps })
    // An off-route visit still belongs to today's visit order when there is one.
    if (vos) v.visitOrderCode = vos.find((o) => isToday(o.date))?.code ?? null
    if (v.includeTax === null) v.includeTax = Number(p.taxInclude) === 1
    if (v.methodId === null) v.methodId = methods.value[0]?.id ?? null
    ready.value = true
  } catch (e) {
    failed.value = e.message
  }
})

const itemHits = computed(() => {
  const s = itemQ.value.trim().toLowerCase()
  return items.value.filter((i) => !s || `${i.name} ${i.initial}`.toLowerCase().includes(s)).slice(0, 50)
})
function addItem(it) {
  const line = v.lines.find((l) => l.item.id === it.id)
  if (line) line.qty += 1
  else v.lines.push({ item: it, qty: 1 })
  pickerOpen.value = false
  itemQ.value = ''
}

const customerKey = computed(() => ({ code: custCode, typeId: cust.value?.typeId ?? null }))
const priced = computed(() =>
  v.lines.map((l) => {
    const unitId = l.item.uomSellId
    const unitPrice = Number(l.item.sellPrice) || 0
    const { discounts, freeGoods } = promosFor({ item: l.item, qty: l.qty, unitId, customer: customerKey.value, promo, itemById })
    const tax = taxes.value.find((t) => t.id === l.item.salesTaxId)
    return { item: l.item, qty: l.qty, unitId, unitPrice, freeGoods, taxId: tax ? tax.id : null, ...priceLine({ unitPrice, qty: l.qty, discounts, tax, includeTax: v.includeTax }) }
  })
)
const totals = computed(() => orderTotals(priced.value))
const discTotal = computed(() => priced.value.reduce((s, l) => s + l.qty * l.disc, 0))

const pay = (inv) => v.pays[inv.code]
const invoicePays = computed(() => invoices.value.map((inv) => ({ inv, p: pay(inv) })).filter(({ p }) => p.fail || p.amount > 0))
const collected = computed(() => (priced.value.length ? Number(v.orderPay) || 0 : 0) + invoicePays.value.reduce((s, { p }) => s + (p.fail ? 0 : Number(p.amount) || 0), 0))
const failCount = computed(() => invoicePays.value.filter(({ p }) => p.fail).length)

async function checkIn() {
  if (!v.scheduled && reasonsOf('USV').length && !v.unscheduledVisitReasonId) return notify('Pilih alasan kunjungan di luar rute.', true)
  busy.value = true
  Object.assign(v, await currentPosition(), { startTime: stamp(), step: 1 })
  busy.value = false
  if (!v.lat) notify('Lokasi tidak didapat. Kunjungan tetap dicatat tanpa GPS.', true)
}

function toPayment() {
  if (!priced.value.length && reasonsOf('NO').length && !v.noOrderReasonId) return notify('Pilih alasan tidak ada order.', true)
  v.step = 2
}

function toFinish() {
  for (const { inv, p } of invoicePays.value) {
    if (!p.fail && p.amount > inv.remaining + 0.5) return notify(`Pembayaran ${inv.code} melebihi sisa tagihan.`, true)
    if (p.fail && !p.notes) return notify(`Isi catatan gagal tagih untuk ${inv.code}.`, true)
  }
  if (priced.value.length && v.orderPay > totals.value.total + 0.5) return notify('Pembayaran order melebihi total order.', true)
  if (collected.value > 0 && !v.methodId) return notify('Pilih metode pembayaran.', true)
  v.step = 3
}

// One POST /mobile/visitorder/submit carries the visit, its order, and every payment. Arrays are [] never null.
function buildBody(visited) {
  const coaCode = methods.value.find((m) => m.id === v.methodId)?.coaCode ?? methods.value[0]?.coaCode ?? null
  const payBase = clientCode('PY')
  let n = 0
  const payment = (transCode, amount, notes, srcTrans) => ({ code: indexedCode(payBase, n++), coaCode, transCode, amount, notesFailCollect: notes || null, srcTrans })
  const now = stamp()
  const hasOrder = visited && priced.value.length > 0
  const t = totals.value
  return {
    code: v.code, date: now, visitOrderCode: v.visitOrderCode, salesmanId: profile.value.salesId, custCode,
    scheduled: v.scheduled, visited, lat: v.lat || null, lng: v.lng || null,
    startTime: v.startTime || now, endTime: now, total: hasOrder ? t.total : 0,
    unscheduledVisitReasonId: v.scheduled ? null : v.unscheduledVisitReasonId,
    noVisitReasonId: visited ? null : v.noVisitReasonId,
    noOrderReasonId: visited && !hasOrder ? v.noOrderReasonId : null,
    image: v.image || null,
    visitReasons: visited ? [...v.visitReasons] : [],
    invoices: visited ? invoicePays.value.map(({ inv, p }) => payment(inv.code, p.fail ? 0 : Number(p.amount), p.fail ? p.notes : null, 'INV')) : [],
    orderHeaders: !hasOrder ? [] : [{
      code: v.orderCode, total: t.total, taxAmount: t.taxAmount, exemptTaxAmount: t.exemptTaxAmount, includeTax: !!v.includeTax,
      finalDisc: 0, finalDiscPercent: 0, subTotal: t.subTotal, rate: 1, dpp: t.dpp, currCode: 'IDR', type: 1,
      paymentTermId: cust.value?.paymentTermId ?? null, paidAmount: Number(v.orderPay) || 0,
      orderDetail: priced.value.map((l) => ({
        itemId: l.item.id, uomId: l.item.uomId, unitId: l.unitId, qty: l.qty, unitPrice: l.unitPrice, disc: l.disc,
        taxId: l.taxId, taxAmount: l.taxAmount, exemptTaxAmount: l.exemptTaxAmount, nettPrice: l.nettPrice, total: l.total, dpp: l.dpp,
        discounts: l.discounts.map(({ promoCode, promoDetailId, name, isPercentage, value, amount }) => ({ promoCode, promoDetailId, name, isPercentage, value, amount })),
        freeGoods: l.freeGoods.map(({ promoCode, itemId, uomId, unitId, qty, unitPrice }) => ({ promoCode, itemId, uomId, unitId, qty, unitPrice }))
      })),
      promotions: [...new Set(priced.value.flatMap((l) => [...l.discounts, ...l.freeGoods].map((x) => x.promoCode)))].map((promoCode) => ({ promoCode, isActive: true })),
      invoices: v.orderPay > 0 ? [payment(v.orderCode, Number(v.orderPay), null, 'ORD')] : []
    }]
  }
}

async function submit(visited) {
  busy.value = true
  try {
    if (!visited) Object.assign(v, await currentPosition())
    const r = ensureSaved(await api.post('/mobile/visitorder/submit', buildBody(visited)))
    try { localStorage.removeItem(KEY) } catch {}
    notify(r.message || 'Kunjungan berhasil disimpan.')
    router.replace('/s/rute')
  } catch (e) {
    notify(e.message, true)
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.line { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; padding: 12px 16px; }
.check { width: 24px; height: 24px; accent-color: var(--primary); }
</style>
