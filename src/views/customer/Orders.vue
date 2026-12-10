<template>
  <main class="page stack">
    <RouterLink class="btn btn--block" to="/p/katalog">Buat pesanan baru</RouterLink>
    <Loading v-if="loading && !items.length" />
    <p v-else-if="error" class="notice notice--error">{{ error }} <button class="btn btn--text" @click="reset">Coba lagi</button></p>
    <p v-else-if="!items.length" class="empty">Belum ada pesanan.</p>
    <div v-else class="list">
      <RouterLink v-for="o in items" :key="o.code" class="item" :to="`/p/pesanan/${o.code}`">
        <div class="item__main"><p class="item__code">{{ o.code }}</p><p class="item__meta">{{ date(o.date) }}</p></div>
        <div class="item__end"><p class="title">{{ rp(o.total) }}</p><span class="pill" :class="orderMark(o.mark)[1]">{{ orderMark(o.mark)[0] }}</span></div>
      </RouterLink>
    </div>
    <button v-if="more && !loading" class="btn btn--secondary btn--block" @click="next">Muat lebih banyak</button>
  </main>
</template>

<script setup>
import { rp, date } from '../../format.js'
import Loading from '../../components/Loading.vue'
import { orderMark, usePaged } from './common.js'

const { items, loading, error, more, reset, next } = usePaged('/mobile/customerorder/order-header', () => ({ sorts: [{ field: 'Date', direction: 'desc' }] }))
</script>
