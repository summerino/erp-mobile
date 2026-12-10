<template>
  <main class="page stack">
    <div class="search"><input v-model="search" class="input" type="search" placeholder="Cari nama atau kode barang" autofocus /></div>
    <Loading v-if="busy" />
    <div v-else-if="error" class="notice notice--error">{{ error }}</div>
    <div v-else-if="!items.length" class="empty">{{ search ? 'Barang tidak ditemukan.' : 'Ketik untuk mencari barang.' }}</div>
    <div v-else class="list">
      <div v-for="i in items" :key="i.id" class="item" style="cursor: default">
        <div class="item__main">
          <p class="item__code">{{ i.name }}</p>
          <p class="item__meta">{{ i.initial }} · {{ i.categoryName }}</p>
        </div>
        <div class="item__end">
          <p class="title">{{ num(i.qtyOnHand) }} <small class="muted">{{ i.uomSellName }}</small></p>
          <p class="small muted">Tersedia {{ num(i.sellQtyAvailable) }}</p>
        </div>
      </div>
    </div>
  </main>
</template>

<script setup>
import { ref, watch } from 'vue'
import Loading from '../../components/Loading.vue'
import { api, rows } from '../../api.js'
import { session } from '../../session.js'
import { num } from '../../format.js'

const search = ref('')
const items = ref([])
const busy = ref(false)
const error = ref('')
let timer
let seq = 0

watch(search, (v) => {
  clearTimeout(timer)
  if (!v.trim()) { seq++; items.value = []; busy.value = false; return }
  timer = setTimeout(async () => {
    const my = ++seq
    busy.value = true
    error.value = ''
    try {
      const r = rows(await api.get('/mobile/item', { search: v.trim(), warehouseCode: session.profile?.warehouseCode, take: 30 }))
      if (my === seq) items.value = r
    } catch (e) {
      if (my === seq) { items.value = []; error.value = e.message }
    } finally {
      if (my === seq) busy.value = false
    }
  }, 350)
})
</script>
