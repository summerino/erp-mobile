import { createRouter, createWebHistory } from 'vue-router'
import { session, isSignedIn } from './session.js'
import sales from './views/sales/routes.js'
import warehouse from './views/warehouse/routes.js'
import customer from './views/customer/routes.js'

// Each role module: { routes: [...], tabs: [{ to, label, icon }] }. Role routes live under /s, /g, /p.
const roles = { sales, warehouse, customer }
const homeOf = { sales: '/s', warehouse: '/g', customer: '/p' }
const roleOfPath = (p) => (p.startsWith('/s') ? 'sales' : p.startsWith('/g') ? 'warehouse' : p.startsWith('/p') ? 'customer' : '')

export const tabsFor = (role) => roles[role]?.tabs ?? []

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (to, from, saved) => saved || { top: 0 },
  routes: [
    { path: '/masuk', name: 'login', component: () => import('./views/Login.vue'), meta: { bare: true, public: true } },
    { path: '/akun', name: 'account', component: () => import('./views/Account.vue'), meta: { title: 'Akun', code: 'AK' } },
    { path: '/', redirect: () => homeOf[session.role] || '/masuk' },
    ...sales.routes,
    ...warehouse.routes,
    ...customer.routes,
    { path: '/:rest(.*)*', redirect: '/' }
  ]
})

router.beforeEach((to) => {
  if (to.meta.public) return isSignedIn() && to.name === 'login' ? '/' : true
  if (!isSignedIn()) return { name: 'login' }
  const r = roleOfPath(to.path)
  if (r && r !== session.role) return homeOf[session.role]
  return true
})
