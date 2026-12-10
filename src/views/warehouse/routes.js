import { icons } from '../../icons.js'
import { kinds } from './kinds.js'

// Per flow: /g/<kind> lists open documents and history; /g/<kind>/:code is the process form.
// Home lives at /g/beranda (not /g) because BottomNav matches tabs by path prefix and /g would stay active everywhere.
const flow = (kind, code) => [
  { path: `/g/${kind}`, component: () => import('./Queue.vue'), props: { kind }, meta: { title: kinds[kind].title, code } },
  { path: `/g/${kind}/:code`, component: () => import('./Process.vue'), props: { kind }, meta: { title: kinds[kind].title, code, back: true } }
]

export default {
  routes: [
    { path: '/g', redirect: '/g/beranda' },
    { path: '/g/beranda', component: () => import('./Home.vue'), meta: { title: 'Gudang', code: 'GD' } },
    ...flow('terima', 'GD'),
    ...flow('kirim', 'GD'),
    ...flow('transfer', 'GD'),
    { path: '/g/stok', component: () => import('./Stock.vue'), meta: { title: 'Cek Stok', code: 'GD', back: true } },
    { path: '/g/absen', component: () => import('./Attendance.vue'), meta: { title: 'Absen', code: 'GD', back: true } }
  ],
  tabs: [
    { to: '/g/beranda', label: 'Beranda', icon: icons.home },
    { to: '/g/terima', label: 'Terima', icon: icons.inbox },
    { to: '/g/kirim', label: 'Kirim', icon: icons.truck },
    { to: '/g/transfer', label: 'Transfer', icon: icons.swap },
    { to: '/akun', label: 'Akun', icon: icons.user }
  ]
}
