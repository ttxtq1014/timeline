import { createRouter, createWebHistory } from 'vue-router'
import TimelinePage from '@/pages/TimelinePage.vue'
import ProjectPage from '@/pages/ProjectPage.vue'
import SettingsPage from '@/pages/SettingsPage.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/timeline' },
    { path: '/timeline', name: 'timeline', component: TimelinePage },
    { path: '/projects/:id', name: 'project', component: ProjectPage, props: true },
    { path: '/settings', name: 'settings', component: SettingsPage },
  ],
})

export default router
