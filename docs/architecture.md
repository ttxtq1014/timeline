# 时间线任务管理系统架构草图

## 1. 目标

这个项目的目标不是单纯做一个时间线页面，而是逐步演进成一个支持：

- 任务创建、编辑、归档、回收站
- 项目管理和项目树视图
- 登录和多端同步
- 离线可用和断网补传
- 单人使用和团队协作

的时间管理系统。

当前阶段的 HTML 原型只负责验证视觉和交互，不承担长期工程结构职责。后续应尽快迁移到可维护的应用架构。

## 2. 推荐技术栈

### 前端

- Vue 3
- TypeScript
- Vite
- Pinia
- Vue Router
- UnoCSS 或 Tailwind CSS
- Day.js
- Zod

### 后端

- NestJS 或 Fastify
- TypeScript
- PostgreSQL
- Prisma
- Redis
- WebSocket 或 SSE

### 其他基础设施

- Object Storage: S3 兼容存储
- Job Queue: BullMQ
- Auth: JWT + Refresh Token
- Observability: OpenTelemetry + structured logs

### 选型原则

- 前后端统一使用 TypeScript，降低上下文切换成本。
- 后端先做模块化单体，不要一开始拆微服务。
- 同步能力要从第一版开始设计，不要等“以后再加”。

## 3. 架构原则

1. UI、应用逻辑、领域模型、基础设施分层。
2. 页面只负责展示和交互，不直接写复杂业务规则。
3. 所有数据读写都通过服务层进入，不直接操作 storage。
4. 任务、项目、工作区、用户是核心实体，优先围绕这些建模。
5. 每个写操作都要能支持乐观更新和冲突处理。

## 4. 总体架构

```mermaid
flowchart TB
  subgraph Client["Client"]
    UI["Vue Pages / Components"]
    Store["Pinia Stores"]
    AppSvc["Application Services"]
    Domain["Domain Models & Rules"]
    Local["Local Cache / IndexedDB"]
    UI --> Store --> AppSvc --> Domain
    AppSvc --> Local
  end

  subgraph Server["Backend"]
    API["REST / WebSocket API"]
    Auth["Auth Module"]
    Task["Task Module"]
    Project["Project Module"]
    Sync["Sync Module"]
    Audit["Activity Log"]
    DB["PostgreSQL"]
    Cache["Redis"]
    API --> Auth
    API --> Task
    API --> Project
    API --> Sync
    API --> Audit
    Auth --> DB
    Task --> DB
    Project --> DB
    Sync --> DB
    Sync --> Cache
    Audit --> DB
  end

  Client --> Server
```

## 5. 前端目录结构

建议按以下方式组织：

```text
frontend/
  src/
    app/
      router/
      layouts/
      providers/
    assets/
    components/
      common/
      timeline/
      task/
      project/
      auth/
    composables/
    domain/
      task/
      project/
      workspace/
      sync/
      auth/
    pages/
      timeline/
      project/
      task/
      auth/
      settings/
    services/
      api/
      storage/
      sync/
    stores/
    styles/
    types/
    utils/
```

### 前端分层职责

- `pages/`: 页面级组合，不写细粒度业务逻辑。
- `components/`: 可复用 UI 组件。
- `domain/`: 领域规则，例如任务排序、状态转换、时间计算。
- `services/`: API、离线缓存、同步队列等基础设施调用。
- `stores/`: 仅保存跨页面状态和视图状态。

## 6. 后端目录结构

建议先做模块化单体：

```text
backend/
  src/
    modules/
      auth/
      users/
      workspaces/
      memberships/
      projects/
      tasks/
      comments/
      attachments/
      sync/
      activity/
    common/
      dto/
      guards/
      interceptors/
      filters/
      utils/
    infra/
      db/
      cache/
      queue/
      storage/
    main.ts
```

### 后端模块职责

- `auth`: 登录、刷新令牌、退出登录。
- `users`: 用户资料。
- `workspaces`: 工作区与多租户边界。
- `memberships`: 用户和工作区的关系、角色权限。
- `projects`: 项目和层级结构。
- `tasks`: 任务的增删改查、状态流转、排序。
- `comments`: 评论和协作讨论。
- `attachments`: 文件上传。
- `sync`: 增量同步、版本校验、冲突解决。
- `activity`: 审计日志和操作记录。

## 7. 核心数据模型

### 7.1 User

```ts
User {
  id: string
  email: string
  name: string
  avatarUrl?: string
  status: 'active' | 'disabled'
  createdAt: string
  updatedAt: string
}
```

### 7.2 Workspace

```ts
Workspace {
  id: string
  name: string
  ownerId: string
  plan: 'free' | 'pro' | 'team'
  createdAt: string
  updatedAt: string
}
```

### 7.3 Membership

```ts
Membership {
  id: string
  workspaceId: string
  userId: string
  role: 'owner' | 'admin' | 'member' | 'viewer'
  createdAt: string
}
```

### 7.4 Project

```ts
Project {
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
```

### 7.5 Task

```ts
Task {
  id: string
  workspaceId: string
  projectId?: string
  title: string
  description?: string
  status: 'todo' | 'doing' | 'done' | 'delay'
  priority: 'low' | 'medium' | 'high' | 'none'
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
```

### 7.6 SyncChange

```ts
SyncChange {
  id: string
  workspaceId: string
  entityType: 'task' | 'project' | 'membership' | 'comment'
  entityId: string
  operation: 'create' | 'update' | 'delete'
  payload: object
  baseVersion: number
  serverVersion: number
  createdAt: string
}
```

## 8. API 草案

### Auth

- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /auth/me`

### Workspace

- `GET /workspaces`
- `POST /workspaces`
- `GET /workspaces/:id`
- `PATCH /workspaces/:id`

### Project

- `GET /workspaces/:id/projects`
- `POST /workspaces/:id/projects`
- `PATCH /projects/:id`
- `DELETE /projects/:id`

### Task

- `GET /workspaces/:id/tasks`
- `POST /workspaces/:id/tasks`
- `PATCH /tasks/:id`
- `DELETE /tasks/:id`
- `POST /tasks/:id/move`
- `POST /tasks/:id/complete`

### Sync

- `GET /sync/pull?cursor=...`
- `POST /sync/push`
- `GET /sync/status`

## 9. 同步策略

### MVP 方案

先做“服务端为准 + 乐观锁 + 增量拉取”。

流程：

1. 客户端本地先更新 UI。
2. 客户端把变更写入离线队列。
3. 后台提交到服务端。
4. 服务端检查 `version` 和 `baseVersion`。
5. 若版本一致，写入成功并返回新版本。
6. 若冲突，返回冲突数据，由客户端提示用户合并或覆盖。

### 同步标记

每条可同步实体都要带：

- `version`
- `updatedAt`
- `deletedAt`
- `workspaceId`

### 本地缓存

建议本地使用：

- IndexedDB 保存任务和项目缓存
- localStorage 保存轻量偏好设置
- 请求队列持久化，支持断网恢复

## 10. 前端状态设计

建议拆成以下几类：

- `authStore`: 登录态、token、当前用户
- `workspaceStore`: 当前工作区、成员、权限
- `taskStore`: 任务列表、增删改查、同步状态
- `projectStore`: 项目列表、树结构
- `uiStore`: 弹窗、选中项、布局状态
- `syncStore`: 队列、重试、冲突提示

## 11. 业务里程碑

### Phase 0: 原型稳定

- 保留 HTML 原型
- 明确视觉和交互
- 统一任务/项目字段

### Phase 1: 前端工程化

- 初始化 Vue 3 + Vite + TypeScript
- 把原型页拆成组件
- 引入路由和 Pinia
- 抽离 mock service

### Phase 2: 真实后端

- 接入 PostgreSQL
- 任务、项目、工作区 CRUD
- 登录和权限

### Phase 3: 同步与离线

- 本地缓存
- 增量同步
- 冲突处理

### Phase 4: 协作能力

- 评论
- 附件
- 活动日志
- 通知

## 12. 风险点

1. 任务排序规则后期容易复杂化，建议尽早统一 `orderKey` 策略。
2. 多端同步如果没有版本号和冲突策略，后面重构成本很高。
3. 项目层级、子任务、任务依赖不要混成一个字段。
4. 时间字段必须统一时区和存储格式，避免跨端错乱。
5. 原型阶段不要提前把所有功能都做进一个文件。

## 13. 建议的第一步

下一步最值得做的是：

1. 把 HTML 原型迁移为 Vue 3 工程。
2. 把当前 `tasks` 和 `projects` 提成统一 domain 模型。
3. 引入 mock API 层，替代直接写 `localStorage`。
4. 再开始补后端。

