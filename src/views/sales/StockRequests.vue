<template>
  <main class="page stack">
    <Loading v-if="!list" />
    <div v-else-if="list.length" class="list">
      <button v-for="r in list" :key="r.code" type="button" class="item" @click="open(r)">
        <div class="item__main">
          <p class="item__code">{{ r.code }}</p>
          <p class="item__meta">{{ date(r.date) }}{{ r.areaName1 ? ` · ${r.areaName1}` : '' }}{{ r.transferCode ? ` · ${r.transferCode}` : '' }}</p>
        </div>
        <span class="pill" :class="r.transferCode ? 'pill--done' : 'pill--wait'">{{ r.transferCode ? 'Dikirim' : 'Menunggu' }}</span>
      </button>
    </div>
    <p v-else class="empty">Belum ada permintaan stok.</p>

    <div class="s-dock s-dock--edge">
      <RouterLink to="/s/stok/baru" class="btn btn--lg btn--block">Minta stok</RouterLink>
    </div>

    <Sheet :open="!!detail" :title="detail?.code" @close="detail = null">
      <Loading v-if="!detail?.lines" />
      <div v-else class="s-sum">
        <div v-for="l in detail.lines" :key="l.lineNo"><span class="muted">{{ l.itemName }}</span><span>{{ num(l.quantity) }} {{ l.unitName }}</span></div>
      </div>
    </Sheet>
  </main>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import Loading from '../../components/Loading.vue'
import Sheet from '../../components/Sheet.vue'
import { api, rows } from '../../api.js'
import { date, num } from '../../format.js'
import { notify } from '../../toast.js'

const list = ref(null)
const detail = ref(null)

onMounted(async () => {
  try { list.value = rows(await api.get('/mobile/itemrequest', { take: 50, sorts: [{ field: 'Date', direction: 'desc' }] })) } catch (e) { list.value = []; notify(e.message, true) }
})

async function open(r) {
  detail.value = { code: r.code }
  try { detail.value = { code: r.code, lines: rows(await api.get('/mobile/itemrequest/detail', { code: r.code })) } } catch (e) { detail.value = null; notify(e.message, true) }
}
</script>
