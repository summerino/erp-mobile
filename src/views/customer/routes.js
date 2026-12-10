import { icons } from '../../icons.js'

const tab = (path, load, title) => ({ path, component: load, meta: { title, code: 'PL' } })
const sub = (path, load, title) => ({ path, component: load, meta: { title, code: 'PL', back: true } })

export default {
  routes: [
    { path: '/p', redirect: '/p/beranda' }, // a tab at plain /p would light up on every /p/* page (prefix match)
    tab('/p/beranda', () => import('./Home.vue'), 'Beranda'),
    tab('/p/katalog', () => import('./Catalog.vue'), 'Katalog'),
    tab('/p/pesanan', () => import('./Orders.vue'), 'Pesanan'),
    tab('/p/tagihan', () => import('./Invoices.vue'), 'Tagihan'),
    sub('/p/keranjang', () => import('./Cart.vue'), 'Keranjang'),
    sub('/p/pesanan/:code', () => import('./OrderDetail.vue'), 'Detail pesanan'),
    sub('/p/tagihan/:code', () => import('./InvoiceDetail.vue'), 'Detail faktur'),
    sub('/p/promo', () => import('./Promos.vue'), 'Promo'),
    sub('/p/kirim', () => import('./Deliveries.vue'), 'Jadwal kirim'),
    sub('/p/kirim/:code', () => import('./DeliveryDetail.vue'), 'Detail pengiriman')
  ],
  tabs: [
    { to: '/p/beranda', label: 'Beranda', icon: icons.home },
    { to: '/p/katalog', label: 'Katalog', icon: icons.box },
    { to: '/p/pesanan', label: 'Pesanan', icon: icons.cart },
    { to: '/p/tagihan', label: 'Tagihan', icon: icons.receipt },
    { to: '/akun', label: 'Akun', icon: icons.user }
  ]
}
