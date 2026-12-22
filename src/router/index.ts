import { createRouter, createWebHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
  routes: [
    { path: '/', name: 'front', component: () => import('@/pages/FrontPage.vue'), meta: { wide: true } },
    { path: '/ledger', name: 'ledger', component: () => import('@/pages/LedgerPage.vue') },
    { path: '/targets', name: 'targets', component: () => import('@/pages/TargetsPage.vue') },
    { path: '/targets/:slug', name: 'target', component: () => import('@/pages/TargetPage.vue'), props: true },
    { path: '/nights', name: 'nights', component: () => import('@/pages/NightsPage.vue') },
    { path: '/nights/:id', name: 'night', component: () => import('@/pages/NightPage.vue'), props: true },
    { path: '/method', name: 'method', component: () => import('@/pages/MethodPage.vue') },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/pages/NotFoundPage.vue') },
  ],
})
