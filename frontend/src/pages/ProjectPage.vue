<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import dayjs from 'dayjs'
import { useRouter } from 'vue-router'
import { useTimelineStore } from '@/stores/timeline'

const props = defineProps<{ id: string }>()
const store = useTimelineStore()
const router = useRouter()

const showEditor = ref(false)
const editingProjectId = ref<string | null>(null)

const projectForm = reactive({
  name: '',
  color: '#818cf8',
  status: 'doing' as const,
  startDate: '',
  endDate: '',
})

const project = computed(() => store.projects.find((item) => item.id === props.id && !item.deletedAt))
const tasks = computed(() => store.tasks.filter((task) => task.projectId === props.id && !task.deletedAt))
const projectList = computed(() => store.projects.filter((item) => !item.deletedAt))

function openCreateProject() {
  editingProjectId.value = null
  Object.assign(projectForm, {
    name: '',
    color: '#818cf8',
    status: 'doing',
    startDate: dayjs(store.selectedDate).format('YYYY-MM-DD'),
    endDate: '',
  })
  showEditor.value = true
}

function openEditProject() {
  if (!project.value) return
  editingProjectId.value = project.value.id
  Object.assign(projectForm, {
    name: project.value.name,
    color: project.value.color,
    status: project.value.status,
    startDate: project.value.startDate ?? '',
    endDate: project.value.endDate ?? '',
  })
  showEditor.value = true
}

function saveProject() {
  if (!projectForm.name.trim()) return

  const payload = {
    name: projectForm.name,
    color: projectForm.color,
    status: projectForm.status,
    startDate: projectForm.startDate,
    endDate: projectForm.endDate,
  }

  if (editingProjectId.value) {
    store.updateProject(editingProjectId.value, payload)
  } else {
    const created = store.createProject(payload)
    router.push({ name: 'project', params: { id: created.id } })
  }

  showEditor.value = false
}

function removeProject() {
  if (!project.value) return
  const currentId = project.value.id
  if (!window.confirm(`删除项目「${project.value.name}」？任务会自动脱离该项目。`)) return
  store.deleteProject(currentId)
  const fallback = store.projects.find((item) => !item.deletedAt && item.id !== currentId)
  if (fallback) router.push({ name: 'project', params: { id: fallback.id } })
  else router.push('/timeline')
}

watch(
  () => props.id,
  (id) => {
    if (id) store.setSelectedProjectId(id)
  },
  { immediate: true },
)
</script>

<template>
  <main class="page">
    <header class="page-header">
      <div>
        <h1>{{ project?.name ?? '项目' }}</h1>
        <p>项目数 {{ projectList.length }} · 关联任务 {{ tasks.length }}</p>
      </div>
      <nav class="nav">
        <RouterLink to="/timeline">返回时间线</RouterLink>
        <button class="btn" @click="openCreateProject">新建项目</button>
      </nav>
    </header>

    <section class="card stack">
      <div class="toolbar">
      <label class="field">
        <span>切换项目</span>
        <select
          :value="props.id"
          @change="
            (event) => {
              const id = (event.target as HTMLSelectElement).value
              router.push({ name: 'project', params: { id } })
            }
          "
        >
          <option v-for="item in projectList" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select>
      </label>
        <div class="row-actions">
          <button class="btn" @click="openEditProject" :disabled="!project">编辑项目</button>
          <button class="btn btn-danger" @click="removeProject" :disabled="!project">删除项目</button>
        </div>
      </div>

      <div class="split">
        <div class="panel">
          <h2>项目概览</h2>
          <p v-if="project" class="desc">
            状态：{{ project.status }}，颜色：{{ project.color }}，开始：{{ project.startDate ?? '未设定' }}，结束：
            {{ project.endDate ?? '未设定' }}
          </p>
          <p v-else class="empty">没有选中项目</p>
        </div>

        <div class="panel">
          <h2>项目任务</h2>
          <div v-if="tasks.length" class="task-list">
            <article v-for="task in tasks" :key="task.id" class="task-item compact">
              <strong>{{ task.title }}</strong>
              <div class="meta">
                <span>{{ task.priority }}</span>
                <span>{{ task.status }}</span>
                <span>{{ task.startAt ? dayjs(task.startAt).format('MM-DD HH:mm') : '未设定' }}</span>
              </div>
            </article>
          </div>
          <p v-else class="empty">该项目还没有任务</p>
        </div>
      </div>
    </section>

    <section v-if="showEditor" class="modal-mask" @click.self="showEditor = false">
      <div class="modal-card">
        <div class="modal-head">
          <h2>{{ editingProjectId ? '编辑项目' : '新建项目' }}</h2>
          <button class="icon-btn" @click="showEditor = false">✕</button>
        </div>

        <div class="form-grid">
          <label class="field span-2">
            <span>项目名称</span>
            <input v-model="projectForm.name" type="text" placeholder="输入项目名称" />
          </label>

          <label class="field">
            <span>状态</span>
            <select v-model="projectForm.status">
              <option value="todo">未开始</option>
              <option value="doing">进行中</option>
              <option value="done">已完成</option>
              <option value="archived">已归档</option>
            </select>
          </label>

          <label class="field">
            <span>颜色</span>
            <input v-model="projectForm.color" type="color" />
          </label>

          <label class="field">
            <span>开始日期</span>
            <input v-model="projectForm.startDate" type="date" />
          </label>

          <label class="field">
            <span>结束日期</span>
            <input v-model="projectForm.endDate" type="date" />
          </label>
        </div>

        <div class="modal-actions">
          <button class="btn" @click="showEditor = false">取消</button>
          <button class="btn btn-primary" @click="saveProject">{{ editingProjectId ? '保存' : '创建' }}</button>
        </div>
      </div>
    </section>
  </main>
</template>
