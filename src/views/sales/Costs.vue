<template>
  <main class="page stack">
    <Loading v-if="!list" />
    <div v-else-if="list.length" class="list">
      <button v-for="c in list" :key="c.code" type="button" class="item" @click="open(c)">
        <div class="item__main">
          <p class="item__code">{{ c.code }}</p>
          <p class="item__meta">{{ date(c.date) }} · {{ rp(c.total) }}</p>
        </div>
        <span class="pill" :class="status(c).cls">{{ status(c).text }}</span>
      </button>
    </div>
    <p v-else class="empty">Belum ada biaya.</p>

    <div class="s-dock s-dock--edge">
      <RouterLink to="/s/biaya/baru" class="btn btn--lg btn--block">Catat biaya</RouterLink>
    </div>

    <Sheet :open="!!detail" :title="detail?.code" @close="detail = null">
      <Loading v-if="!detail?.lines" />
      <template v-else>
        <div class="s-sum">
          <div v-for="l in detail.lines" :key="l.lineNo"><span class="muted">{{ l.coaName }}{{ l.notes ? ` · ${l.notes}` : '' }}</span><span>{{ rp(l.amount) }}</span></div>
          <div class="s-sum__total"><span>Total</span><span>{{ rp(detail.total) }}</span></div>
        </div>
        <img v-for="im in detail.images" :key="im.lineNo" :src="imageUrl(im.image)" alt="Foto nota" class="receipt" />
      </template>
    </Sheet>
  </main>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import Loading from '../../components/Loading.vue'
import Sheet from '../../components/Sheet.vue'
import { api, rows, imageUrl } from '../../api.js'
import { rp, date } from '../../format.js'
import { notify } from '../../toast.js'

const list = ref(null)
const detail = ref(null)
const status = (c) => (c.approvedDate ? { text: 'Disetujui', cls: 'pill--done' } : c.mark === 'R' ? { text: 'Ditolak', cls: 'pill--late' } : { text: 'Menunggu', cls: 'pill--wait' })

onMounted(async () => {
  try { list.value = rows(await api.get('/mobile/cost', { take: 50, sorts: [{ field: 'Date', direction: 'desc' }] })) } catch (e) { list.value = []; notify(e.message, true) }
})

async function open(c) {
  detail.value = { code: c.code, total: c.total }
  try {
    const [lines, images] = await Promise.all([api.get('/mobile/cost/detail', { code: c.code }).then(rows), api.get('/mobile/cost/image', { code: c.code }).then(rows)])
    detail.value = { ...detail.value, lines, images }
  } catch (e) {
    detail.value = null
    notify(e.message, true)
  }
}
</script>

<style scoped>
.receipt { width: 100%; background: var(--rule); }
</style>
