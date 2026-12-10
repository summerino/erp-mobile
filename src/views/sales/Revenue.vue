<template>
  <main class="page stack">
    <div class="kpi" :class="{ 'kpi--alert': sum < 0 }">
      <p class="label muted">Pendapatan bersih 30 hari</p>
      <p class="kpi__value" :class="{ brick: sum < 0 }"><small>Rp</small>{{ list ? num(Math.round(sum)) : '–' }}</p>
    </div>
    <p class="small muted">Tagihan yang diterima dikurangi biaya, per hari.</p>

    <Loading v-if="!list" />
    <div v-else-if="list.length" class="list">
      <button v-for="d in list" :key="d.date" type="button" class="item" @click="open(d)">
        <div class="item__main"><p class="item__code">{{ date(d.date) }}</p></div>
        <span class="item__end title" :class="{ brick: d.total < 0 }">{{ rp(d.total) }}</span>
      </button>
    </div>
    <p v-else class="empty">Belum ada pendapatan.</p>

    <Sheet :open="!!detail" :title="detail ? date(detail.date) : ''" @close="detail = null">
      <Loading v-if="!detail?.income" />
      <div v-else class="s-sum">
        <p class="label muted">Diterima</p>
        <div v-for="(x, i) in detail.income" :key="'i' + i"><span class="muted">{{ x.coaName }}</span><span>{{ rp(x.amount) }}</span></div>
        <p v-if="!detail.income.length" class="small muted">–</p>
        <p class="label muted">Biaya</p>
        <div v-for="(x, i) in detail.cost" :key="'c' + i"><span class="muted">{{ x.coaName }}</span><span>{{ rp(-x.amount) }}</span></div>
        <p v-if="!detail.cost.length" class="small muted">–</p>
        <div class="s-sum__total"><span>Bersih</span><span>{{ rp(detail.total) }}</span></div>
      </div>
    </Sheet>
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import Loading from '../../components/Loading.vue'
import Sheet from '../../components/Sheet.vue'
import { api, rows } from '../../api.js'
import { rp, num, date, isoDate } from '../../format.js'
import { notify } from '../../toast.js'

const list = ref(null)
const detail = ref(null)
const sum = computed(() => (list.value ?? []).reduce((s, d) => s + (d.total || 0), 0))

onMounted(async () => {
  try { list.value = rows(await api.get('/mobile/netrevenue', { take: 30, sorts: [{ field: 'Date', direction: 'desc' }] })) } catch (e) { list.value = []; notify(e.message, true) }
})

async function open(d) {
  detail.value = { date: d.date, total: d.total }
  const day = isoDate(d.date)
  try {
    const [income, cost] = await Promise.all([api.get('/mobile/netrevenue/income', { date: day }).then(rows), api.get('/mobile/netrevenue/cost', { date: day }).then(rows)])
    detail.value = { ...detail.value, income, cost }
  } catch (e) {
    detail.value = null
    notify(e.message, true)
  }
}
</script>

<style scoped>
.kpi--alert { border-top-color: var(--vermilion); }
</style>
