import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { seedProjects, seedTasks, seedWorkspace } from '@/services/mock-data'
import type { Project, Task, TaskPriority, TaskStatus, Workspace } from '@/domain/models'

type TaskDraft = {
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  startAt: string
  dueAt: string
  projectId: string
}

type ProjectDraft = {
  name: string
  color: string
  status: Project['status']
  startDate: string
  endDate: string
}

type PersistedState = {
  workspace: Workspace
  projects: Project[]
  tasks: Task[]
}

const STORAGE_KEY = 'timeline-app-state-v1'

function nowIso() {
  return new Date().toISOString()
}

function genId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function loadPersistedState(): PersistedState | null {
  if (typeof window === 'undefined') return null

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as PersistedState
  } catch {
    return null
  }
}

function persistState(state: PersistedState) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export const useTimelineStore = defineStore('timeline', () => {
  const persisted = loadPersistedState()

  const workspace = ref<Workspace>(persisted?.workspace ?? clone(seedWorkspace))
  const projects = ref<Project[]>(persisted?.projects ?? clone(seedProjects))
  const tasks = ref<Task[]>(persisted?.tasks ?? clone(seedTasks))
  const selectedDate = ref('2026-06-15')

  const selectedProjectId = ref<string>(projects.value[0]?.id ?? '')

  const selectedProject = computed(() => projects.value.find((project) => project.id === selectedProjectId.value))
  const tasksForSelectedDate = computed(() =>
    tasks.value.filter((task) => task.startAt?.slice(0, 10) === selectedDate.value && !task.deletedAt),
  )
  const tasksForSelectedProject = computed(() =>
    tasks.value.filter((task) => task.projectId === selectedProjectId.value && !task.deletedAt),
  )

  function createTask(draft: TaskDraft) {
    const timestamp = nowIso()
    const task: Task = {
      id: genId('t'),
      workspaceId: workspace.value.id,
      projectId: draft.projectId || undefined,
      title: draft.title.trim(),
      description: draft.description.trim() || undefined,
      status: draft.status,
      priority: draft.priority,
      startAt: draft.startAt || undefined,
      dueAt: draft.dueAt || undefined,
      completedAt: draft.status === 'done' ? timestamp : undefined,
      orderKey: genId('o'),
      version: 1,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    tasks.value.unshift(task)
    return task
  }

  function updateTask(id: string, patch: Partial<TaskDraft>) {
    const task = tasks.value.find((item) => item.id === id)
    if (!task) return

    if (patch.title !== undefined) task.title = patch.title.trim()
    if (patch.description !== undefined) task.description = patch.description.trim() || undefined
    if (patch.status !== undefined) {
      task.status = patch.status
      task.completedAt = patch.status === 'done' ? task.completedAt ?? nowIso() : undefined
    }
    if (patch.priority !== undefined) task.priority = patch.priority
    if (patch.startAt !== undefined) task.startAt = patch.startAt || undefined
    if (patch.dueAt !== undefined) task.dueAt = patch.dueAt || undefined
    if (patch.projectId !== undefined) task.projectId = patch.projectId || undefined

    task.version += 1
    task.updatedAt = nowIso()
  }

  function deleteTask(id: string) {
    const task = tasks.value.find((item) => item.id === id)
    if (!task) return
    task.deletedAt = nowIso()
    task.updatedAt = nowIso()
  }

  function createProject(draft: ProjectDraft) {
    const timestamp = nowIso()
    const project: Project = {
      id: genId('p'),
      workspaceId: workspace.value.id,
      name: draft.name.trim(),
      color: draft.color,
      status: draft.status,
      startDate: draft.startDate || undefined,
      endDate: draft.endDate || undefined,
      version: 1,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    projects.value.unshift(project)
    return project
  }

  function updateProject(id: string, patch: Partial<ProjectDraft>) {
    const project = projects.value.find((item) => item.id === id)
    if (!project) return

    if (patch.name !== undefined) project.name = patch.name.trim()
    if (patch.color !== undefined) project.color = patch.color
    if (patch.status !== undefined) project.status = patch.status
    if (patch.startDate !== undefined) project.startDate = patch.startDate || undefined
    if (patch.endDate !== undefined) project.endDate = patch.endDate || undefined

    project.version += 1
    project.updatedAt = nowIso()
  }

  function deleteProject(id: string) {
    const project = projects.value.find((item) => item.id === id)
    if (!project) return
    project.deletedAt = nowIso()
    project.updatedAt = nowIso()

    tasks.value.forEach((task) => {
      if (task.projectId === id && !task.deletedAt) {
        task.projectId = undefined
        task.updatedAt = nowIso()
        task.version += 1
      }
    })
  }

  function setSelectedDate(date: string) {
    selectedDate.value = date
  }

  function setSelectedProjectId(projectId: string) {
    selectedProjectId.value = projectId
  }

  function restoreSeedData() {
    workspace.value = clone(seedWorkspace)
    projects.value = clone(seedProjects)
    tasks.value = clone(seedTasks)
    selectedProjectId.value = projects.value[0]?.id ?? ''
  }

  watch(
    [workspace, projects, tasks],
    () => {
      persistState({
        workspace: workspace.value,
        projects: projects.value,
        tasks: tasks.value,
      })
    },
    { deep: true },
  )

  return {
    workspace,
    projects,
    tasks,
    selectedDate,
    selectedProjectId,
    selectedProject,
    tasksForSelectedDate,
    tasksForSelectedProject,
    createTask,
    updateTask,
    deleteTask,
    createProject,
    updateProject,
    deleteProject,
    setSelectedDate,
    setSelectedProjectId,
    restoreSeedData,
  }
})
