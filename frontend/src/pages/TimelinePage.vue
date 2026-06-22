<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import dayjs from 'dayjs'
import { useTimelineStore } from '@/stores/timeline'
import { sortTasksForTimeline, groupByDate } from '@/domain/timeline'

const store = useTimelineStore()

const projectOptions = computed(() => store.projects.filter((project) => !project.deletedAt))
const tasks = computed(() => store.tasks.filter((task) => !task.deletedAt))
const sortedTasks = computed(() => sortTasksForTimeline(tasks.value))
const groupedTasks = computed(() => groupByDate(sortedTasks.value))
const selectedDateTasks = computed(() => groupedTasks.value[store.selectedDate] ?? [])

const showEditor = ref(false)
const editingTaskId = ref<string | null>(null)

const taskForm = reactive({
  title: '',
  description: '',
  status: 'todo' as const,
  priority: 'medium' as const,
  startAt: '',
  dueAt: '',
  projectId: '',
})

function resetForm() {
  Object.assign(taskForm, {
    title: '',
    description: '',
    status: 'todo',
    priority: 'medium',
    startAt: `${store.selectedDate}T09:00`,
    dueAt: `${store.selectedDate}T10:00`,
    projectId: '',
  })
}

function openCreateTask() {
  editingTaskId.value = null
  resetForm()
  showEditor.value = true
}

function openEditTask(taskId: string) {
  const task = store.tasks.find((item) => item.id === taskId)
  if (!task) return

  editingTaskId.value = task.id
  Object.assign(taskForm, {
    title: task.title,
    description: task.description ?? '',
    status: task.status,
    priority: task.priority,
    startAt: task.startAt ? dayjs(task.startAt).format('YYYY-MM-DDTHH:mm') : '',
    dueAt: task.dueAt ? dayjs(task.dueAt).format('YYYY-MM-DDTHH:mm') : '',
    projectId: task.projectId ?? '',
  })
  showEditor.value = true
}

function saveTask() {
  if (!taskForm.title.trim()) return

  const payload = {
    title: taskForm.title,
    description: taskForm.description,
    status: taskForm.status,
    priority: taskForm.priority,
    startAt: taskForm.startAt ? dayjs(taskForm.startAt).toISOString() : '',
    dueAt: taskForm.dueAt ? dayjs(taskForm.dueAt).toISOString() : '',
    projectId: taskForm.projectId,
  }

  if (editingTaskId.value) {
    store.updateTask(editingTaskId.value, payload)
  } else {
    store.createTask(payload)
  }

  showEditor.value = false
}

function removeTask(taskId: string) {
  const task = store.tasks.find((item) => item.id === taskId)
  if (!task) return
  if (!window.confirm(`删除任务「${task.title}」？`)) return
  store.deleteTask(taskId)
}

function projectName(projectId?: string) {
  return store.projects.find((project) => project.id === projectId)?.name ?? '未分类'
}

resetForm()
</script>

<template>
  <main class="page">
    <header class="page-header">
      <div>
        <h1>时间线</h1>
        <p>当前工作区：{{ store.workspace.name }} · {{ store.tasks.length }} 个任务</p>
      </div>
      <nav class="nav">
        <RouterLink to="/timeline">时间线</RouterLink>
        <RouterLink
          v-if="projectOptions.length"
          :to="{ name: 'project', params: { id: projectOptions[0].id } }"
        >
          项目
        </RouterLink>
        <span v-else class="btn" style="pointer-events: none; opacity: 0.5">项目</span>
        <RouterLink to="/settings">设置</RouterLink>
      </nav>
    </header>

    <section class="card stack">
      <div class="toolbar">
        <label class="field">
          <span>日期</span>
          <input v-model="store.selectedDate" type="date" />
        </label>
        <button class="btn" @click="store.restoreSeedData()">重置示例</button>
        <button class="btn btn-primary" @click="openCreateTask">新建任务</button>
      </div>

      <div class="split">
        <div class="panel">
          <h2>当日任务</h2>
          <p class="muted">{{ store.selectedDate }}</p>

          <div v-if="selectedDateTasks.length" class="task-list">
            <article v-for="task in selectedDateTasks" :key="task.id" class="task-item">
              <strong>{{ task.title }}</strong>
              <p v-if="task.description" class="desc">{{ task.description }}</p>
              <div class="meta">
                <span>{{ projectName(task.projectId) }}</span>
                <span>{{ task.priority }}</span>
                <span>{{ task.status }}</span>
                <span>{{ task.startAt ? dayjs(task.startAt).format('HH:mm') : '未设定' }}</span>
              </div>
              <div class="row-actions">
                <button class="btn btn-small" @click="openEditTask(task.id)">编辑</button>
                <button class="btn btn-small btn-danger" @click="removeTask(task.id)">删除</button>
              </div>
            </article>
          </div>
          <p v-else class="empty">这一天还没有任务</p>
        </div>

        <div class="panel">
          <h2>全部任务</h2>
          <div v-if="sortedTasks.length" class="task-list">
            <article v-for="task in sortedTasks.slice(0, 8)" :key="task.id" class="task-item compact">
              <strong>{{ task.title }}</strong>
              <div class="meta">
                <span>{{ task.startAt ? dayjs(task.startAt).format('MM-DD HH:mm') : '未设定' }}</span>
                <span>{{ projectName(task.projectId) }}</span>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>

    <section v-if="showEditor" class="modal-mask" @click.self="showEditor = false">
      <div class="modal-card">
        <div class="modal-head">
          <h2>{{ editingTaskId ? '编辑任务' : '新建任务' }}</h2>
          <button class="icon-btn" @click="showEditor = false">✕</button>
        </div>

        <div class="form-grid">
          <label class="field span-2">
            <span>任务标题</span>
            <input v-model="taskForm.title" type="text" placeholder="输入任务标题" />
          </label>

          <label class="field">
            <span>状态</span>
            <select v-model="taskForm.status">
              <option value="todo">待开始</option>
              <option value="doing">进行中</option>
              <option value="done">已完成</option>
              <option value="delay">已延期</option>
            </select>
          </label>

          <label class="field">
            <span>优先级</span>
            <select v-model="taskForm.priority">
              <option value="high">高</option>
              <option value="medium">中</option>
              <option value="low">低</option>
              <option value="none">无</option>
            </select>
          </label>

          <label class="field">
            <span>开始时间</span>
            <input v-model="taskForm.startAt" type="datetime-local" />
          </label>

          <label class="field">
            <span>截止时间</span>
            <input v-model="taskForm.dueAt" type="datetime-local" />
          </label>

          <label class="field span-2">
            <span>所属项目</span>
            <select v-model="taskForm.projectId">
              <option value="">未分类</option>
              <option v-for="project in projectOptions" :key="project.id" :value="project.id">
                {{ project.name }}
              </option>
            </select>
          </label>

          <label class="field span-2">
            <span>任务描述</span>
            <textarea v-model="taskForm.description" rows="4" placeholder="补充任务说明"></textarea>
          </label>
        </div>

        <div class="modal-actions">
          <button class="btn" @click="showEditor = false">取消</button>
          <button class="btn btn-primary" @click="saveTask">{{ editingTaskId ? '保存' : '创建' }}</button>
        </div>
      </div>
    </section>
  </main>
</template>
