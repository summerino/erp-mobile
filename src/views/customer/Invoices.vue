<template>
  <main class="page stack">
    <div class="tabs" role="tablist">
      <button v-for="t in tabList" :key="t" role="tab" :aria-selected="tab === t" @click="tab = t">{{ t }}</button>
    </div>
    <Loading v-if="loading && !items.length" />
    <p v-else-if="error" class="notice notice--error">{{ error }} <button class="btn btn--text" @click="reset">Coba lagi</button></p>
    <p v-else-if="!shown.length" class="empty">{{ items.length ? 'Tidak ada faktur dengan status ini.' : 'Belum ada faktur.' }}</p>
    <div v-else class="list">
      <RouterLink v-for="i in shown" :key="i.code" class="item" :to="`/p/tagihan/${i.code}`">
        <div class="item__main"><p class="item__code">{{ i.code }}</p><p class="item__meta">{{ date(i.date) }}</p></div>
        <div class="item__end"><p class="title">{{ rp(i.total) }}</p><span class="pill" :class="invoiceClass(i.status)">{{ i.status }}</span></div>
      </RouterLink>
    </div>
    <button v-if="more && !loading" class="btn btn--secondary btn--block" @click="next">Muat lebih banyak</button>
  </main>
</template>

<script setup>
import { computed, ref } from 'vue'
import { rp, date } from '../../format.js'
import Loading from '../../components/Loading.vue'
import { invoiceClass, usePaged } from './common.js'

const tabList = ['Semua', 'Belum', 'Sebagian', 'Lunas']
const tab = ref('Semua')
// Status is computed server-side per row, so the tabs filter the loaded pages.
const { items, loading, error, more, reset, next } = usePaged('/mobile/customertransaction', () => ({ sorts: [{ field: 'Date', direction: 'desc' }] }), 30)
const shown = computed(() => (tab.value === 'Semua' ? items.value : items.value.filter((i) => i.status === tab.value)))
</script>
