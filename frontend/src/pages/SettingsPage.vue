<script setup lang="ts">
import { useTimelineStore } from '@/stores/timeline'

const store = useTimelineStore()

function clearStorage() {
  if (!window.confirm('清除本地保存的数据并恢复示例？')) return
  window.localStorage.removeItem('timeline-app-state-v1')
  store.restoreSeedData()
}
</script>

<template>
  <main class="page">
    <header class="page-header">
      <div>
        <h1>设置</h1>
        <p>预留同步、账号、通知配置入口</p>
      </div>
      <nav class="nav">
        <RouterLink to="/timeline">返回时间线</RouterLink>
      </nav>
    </header>

    <section class="card stack">
      <div class="panel">
        <h2>数据</h2>
        <p class="desc">当前工作区：{{ store.workspace.name }}，任务 {{ store.tasks.length }} 条，项目 {{ store.projects.length }} 个。</p>
        <div class="row-actions" style="margin-top: 12px">
          <button class="btn" @click="store.restoreSeedData()">恢复示例数据</button>
          <button class="btn btn-danger" @click="clearStorage">清空本地数据</button>
        </div>
      </div>

      <div class="panel">
        <h2>后续入口</h2>
        <p class="desc">这里后续会接入账号、同步策略、通知、主题和导出功能。</p>
      </div>
    </section>
  </main>
</template>
