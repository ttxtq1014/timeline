import type { Project, Task, Workspace } from '@/domain/models'

export const seedWorkspace: Workspace = {
  id: 'ws_1',
  name: '个人工作区',
  ownerId: 'u_1',
  plan: 'pro',
  createdAt: '2026-06-01T00:00:00.000Z',
  updatedAt: '2026-06-01T00:00:00.000Z',
}

export const seedProjects: Project[] = [
  {
    id: 'p_1',
    workspaceId: 'ws_1',
    name: '需求管理平台',
    color: '#818cf8',
    status: 'doing',
    startDate: '2026-06-01',
    endDate: '2026-07-15',
    version: 1,
    createdAt: '2026-06-01T00:00:00.000Z',
    updatedAt: '2026-06-01T00:00:00.000Z',
  },
]

export const seedTasks: Task[] = [
  {
    id: 't_1',
    workspaceId: 'ws_1',
    projectId: 'p_1',
    title: '完成技术方案评审文档',
    description: '架构设计、选型、风险评估',
    status: 'doing',
    priority: 'high',
    startAt: '2026-06-15T09:00:00.000Z',
    dueAt: '2026-06-15T10:00:00.000Z',
    orderKey: '001',
    version: 1,
    createdAt: '2026-06-15T00:00:00.000Z',
    updatedAt: '2026-06-15T00:00:00.000Z',
  },
  {
    id: 't_2',
    workspaceId: 'ws_1',
    projectId: 'p_1',
    title: '每日站会',
    description: '同步进度',
    status: 'todo',
    priority: 'medium',
    startAt: '2026-06-15T10:00:00.000Z',
    dueAt: '2026-06-15T10:15:00.000Z',
    orderKey: '002',
    version: 1,
    createdAt: '2026-06-15T00:00:00.000Z',
    updatedAt: '2026-06-15T00:00:00.000Z',
  },
]
