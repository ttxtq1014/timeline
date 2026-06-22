import dayjs from 'dayjs'
import type { Task } from './models'

export function sortTasksForTimeline(tasks: Task[]) {
  const order: Record<Task['priority'], number> = {
    high: 0,
    medium: 1,
    low: 2,
    none: 3,
  }

  return [...tasks].sort((a, b) => {
    if (a.status === 'done' && b.status !== 'done') return 1
    if (a.status !== 'done' && b.status === 'done') return -1

    const priorityDiff = order[a.priority] - order[b.priority]
    if (priorityDiff !== 0) return priorityDiff

    const aTime = a.startAt ? dayjs(a.startAt).valueOf() : Number.MAX_SAFE_INTEGER
    const bTime = b.startAt ? dayjs(b.startAt).valueOf() : Number.MAX_SAFE_INTEGER
    return aTime - bTime
  })
}

export function groupByDate(tasks: Task[]) {
  return tasks.reduce<Record<string, Task[]>>((acc, task) => {
    const key = task.startAt?.slice(0, 10) ?? 'unplanned'
    acc[key] ||= []
    acc[key].push(task)
    return acc
  }, {})
}
