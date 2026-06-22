export type TaskStatus = 'todo' | 'doing' | 'done' | 'delay'
export type TaskPriority = 'none' | 'low' | 'medium' | 'high'
export type WorkspaceRole = 'owner' | 'admin' | 'member' | 'viewer'

export interface Task {
  id: string
  workspaceId: string
  projectId?: string
  title: string
  description?: string
  status: TaskStatus
  priority: TaskPriority
  startAt?: string
  dueAt?: string
  completedAt?: string
  assigneeId?: string
  orderKey: string
  version: number
  deletedAt?: string
  createdAt: string
  updatedAt: string
}

export interface Project {
  id: string
  workspaceId: string
  name: string
  color: string
  status: 'todo' | 'doing' | 'done' | 'archived'
  startDate?: string
  endDate?: string
  parentId?: string
  version: number
  deletedAt?: string
  createdAt: string
  updatedAt: string
}

export interface Workspace {
  id: string
  name: string
  ownerId: string
  plan: 'free' | 'pro' | 'team'
  createdAt: string
  updatedAt: string
}
