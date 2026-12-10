import { icons } from '../../icons.js'
import './sales.css'

const tab = { code: 'PJ' }
const back = { code: 'PJ', back: true }
const more = 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'

// Home lives at /s/beranda: BottomNav marks a tab active by path prefix, so a "/s" tab would light up on every Penjual page.
export default {
  routes: [
    { path: '/s', redirect: '/s/beranda' },
    { path: '/s/beranda', component: () => import('./Home.vue'), meta: { ...tab, title: 'Beranda' } },
    { path: '/s/rute', component: () => import('./Route.vue'), meta: { ...tab, title: 'Rute hari ini' } },
    { path: '/s/riwayat', component: () => import('./History.vue'), meta: { ...tab, title: 'Riwayat' } },
    { path: '/s/lainnya', component: () => import('./More.vue'), meta: { ...tab, title: 'Lainnya' } },
    { path: '/s/kunjungan/:cust', component: () => import('./Visit.vue'), meta: { ...back, title: 'Kunjungan' } },
    { path: '/s/pelanggan', component: () => import('./Customers.vue'), meta: { ...back, title: 'Pelanggan' } },
    { path: '/s/pelanggan/baru', component: () => import('./CustomerNew.vue'), meta: { ...back, title: 'Pelanggan baru' } },
    { path: '/s/absen', component: () => import('./Attendance.vue'), meta: { ...back, title: 'Absensi' } },
    { path: '/s/biaya', component: () => import('./Costs.vue'), meta: { ...back, title: 'Biaya' } },
    { path: '/s/biaya/baru', component: () => import('./CostNew.vue'), meta: { ...back, title: 'Catat biaya' } },
    { path: '/s/stok', component: () => import('./StockRequests.vue'), meta: { ...back, title: 'Permintaan stok' } },
    { path: '/s/stok/baru', component: () => import('./StockRequestNew.vue'), meta: { ...back, title: 'Minta stok' } },
    { path: '/s/pendapatan', component: () => import('./Revenue.vue'), meta: { ...back, title: 'Pendapatan bersih' } }
  ],
  tabs: [
    { to: '/s/beranda', label: 'Beranda', icon: icons.home },
    { to: '/s/rute', label: 'Rute', icon: icons.route },
    { to: '/s/riwayat', label: 'Riwayat', icon: icons.chart },
    { to: '/s/lainnya', label: 'Lainnya', icon: more },
    { to: '/akun', label: 'Akun', icon: icons.user }
  ]
}
