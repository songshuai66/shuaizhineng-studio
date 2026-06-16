---
name: page-refactor
description: "前端页面逐页审计与修复（含权限审计）。当用户说'继续页面梳理'、'页面审计'、'审查页面'、'逐页审查'、'梳理前端页面'、'检查页面'、'按钮联动'、'数据来源检查'、'谁能看这个按钮'、'这个页面谁能进'、'权限审计'、'查权限'时触发。逐个元素审计（元素名/数据库列/多源冲突/问题/权限码/可见角色）→标注→确认→修复→更新报告。"
---

# 前端页面逐页审计与修复

## 核心原则

审计一页 → 标注问题 → 确认 → 立即修复 → 验证 → commit。不留尾巴。

用户操作方式：对着前端页面逐个按钮试验功能，指出数据来源、联动关系是否正确，指定正确的数据源。

---

## 工作流（五步 + 两个强制检查点）

### 第一步：逐页分析

对当前页面做完整审计，每个元素输出以下 8 个字段：

| 字段 | 含义 | 要求 |
|------|------|------|
| `elem` | 元素名称（中文+变量名） | 必须。如 `新增客户按钮<br><small>addBtn（新增客户按钮）</small>` |
| `dbCol` | 关联数据库表.列 | 必须。追溯到 表.列 级别，追不到标"待确认" |
| `multi` | 数据来源是否冲突 | 必须。🟢正常 / 🟡多源合理 / 🔴冲突 |
| `problem` | 问题描述 | 必须。见下方写法规范 |
| `status` | 解决状态 | 必须。done（已解决）/ pending（正常）/ todo（待修复） |
| `permissionCode` | 权限码 | 必须有。如 `customers:add（客户管理 > 新增客户）` |
| `permissionType` | 权限类型 | 必须有。page（页面）/ button（按钮）/ field（字段） |
| `visibleRoles` | 可见角色 | 必须有。如 `管理员, 客户总经理（admin, customer manager）` |

**弹窗内的按钮和字段也要单独列出。**

### problem 字段写法规范

**大白话，必须带一个具体例子。** 格式：`问题是什么。比如你XXX，就会XXX。`

- ✅ `写死在代码里，不是读数据库。比如你想加个新字段到表单，得改 JSX 文件重新发布，不能像自定义字段那样在设置页点两下就行。`
- ✅ `这个按钮点了没反应。比如在客户池里勾选了 3 个客户，点击"批量转入"，弹窗弹不出来，控制台报错说缺少 customer_manager_id 字段。`
- ✅ `同一个值有两个地方能改，改了一个另一个不动。比如在设置页关了"手机号"列的显示，但客户池列表里还在，因为 CORE_VISIBLE_KEYS 强制把它显示了。`
- ❌ `⚠️ 硬编码` — 太简略，看不出问题
- ❌ `多源冲突` — 没说冲突在哪

### 多源标记含义

| 标记 | 含义 |
|------|------|
| 🟢 正常 | 数据来源单一，逻辑清晰 |
| 🟡 多源合理 | 不同来源各管各的，互不冲突 |
| 🔴 冲突 | 多个地方能改同一个值，改了一个另一个不动

### 权限码匹配规则

每个元素自动匹配权限码，分三种来源：

| 元素类型 | 查哪里 | 示例 |
|---------|--------|------|
| 页面/菜单 | `PERMISSION_TREE`（前端 `permissionTree.js`） | 客户池 → `customers:pool（客户管理 > 客户池）` |
| 按钮/操作 | `PERMISSION_MAP`（后端 `permission.js`） | 新增按钮 → `customers:add（客户管理 > 新增客户）` |
| 表格列/字段 | `field_role_permissions` 表 | 手机号列 → `phone（客户管理 > 字段 > 手机号码）` |

**查角色**：从 `roles` 表的 `permissions` JSON 字段（`pages[]` + `buttons[]`）匹配，`data_scope` 决定数据范围（all（全部）/ department（本部门）/ self（仅自己））。

**权限4列格式**（中英双语）：
- `permissionCode`: `customers:add（客户管理 > 新增客户）`
- `permissionType`: `button（按钮）` / `page（页面）` / `field（字段）`
- `visibleRoles`: `管理员, 客户总经理（admin, customer manager）`

### 第二步：用户确认

用 AskUserQuestion 给出选项：
- 确认修复 (Recommended) — 列出具体改动文件清单
- 先标记待定 — 记录问题但暂不改动
- 架构性暂不改 — 涉及架构重构，另案处理

### 第三步：立即修复（确认后）

一次性完成所有层面的修改：

**前端层：**
- 改数据读取路径（API 调用、字段名）
- 删多余兜底逻辑（localStorage 兜底、硬编码兜底），让数据来源唯一化
- 修复死按钮（补 onClick 处理）
- 删死代码（不可达的页面/组件）

**后端层（如需）：**
- 补 API 端点
- 改 SQL 查询字段名
- 调整返回数据结构

**联动层（如需）：**
- 同步修改关联页面
- 更新权限/菜单配置

### 第四步：更新报告（强制自检）

修改完成后，更新三个文件。**更新后逐项自检：**

> "页面审计报告 ✓ / page-decisions ✓ / 术语词典 ✓"

| 报告 | 路径 | 更新内容 |
|------|------|----------|
| 页面审计报告 | `docs/page-refactor/页面审计报告.html` | 元素 `status` + `dbCol` + 权限4列 |
| page-decisions | `docs/page-refactor/page-decisions.md` | 对应页面决策和修复状态 |
| 术语词典 | `docs/page-refactor/术语词典.html` | 改名映射（如有字段名变更） |
| 系统审计报告 | `docs/db-refactor/系统审计报告.html` | 如涉及表结构变更，同步更新 |

### 第五步：验证 + commit

**⚠️ 强制：验证步骤**
1. 启动前端开发服务器：`cd xiangmu/qianduan && npm run dev`
2. 打开修改的页面，逐按钮验证功能正常
3. 确认数据来源已按决策切换（不再是旧源）
4. 如果验证失败 → 修复 → 重新验证 → 通过后再 commit

**⚠️ 强制：commit 步骤**
- 每页改完立即 commit，不堆着
- commit message 格式：`fix(page): PXX-X <页面名> — <修复摘要>`

---

## 状态标记体系

| 标记 | 含义 |
|------|------|
| ✅ 已解决 | 问题已修复+验证通过+已commit |
| 🔧 待修复 | 已决策但代码未改 |
| ⏳ 待审计 | 尚未分析 |
| ❌ 已删除 | 元素/页面已移除 |

---

## 已知缺陷 & 应对

| 缺陷 | 应对 |
|------|------|
| 弹窗按钮容易被忽略 | 第一步强制检查页面所有 Modal/Drawer 中的按钮和表单字段 |
| 数据源追溯不到底（只知道 API 不知道表.列） | `dbCol` 必须追溯到 表.列 级别，追不到标"待确认" |
| problem 太简略看不出问题 | 强制用大白话+举例，格式：问题是什么。比如你XXX，就会XXX |
| 权限码漏填 | 每个元素4列权限字段必填 |
| 改字段名可能影响其他页面 | 修复前用 codegraph 查全量引用，列清单确认 |
| 报告不同步 | 第四步强制自检清单 |
| 无验证可能改了但页面崩了 | 第五步强制浏览器验证 |

---

## 当前进度

审计进度记录在 `docs/page-refactor/page-decisions.md`。

共 14 模块约 55 页面，P01 客户管理 3 页已完成审计（2026-06-13），2026-06-14 跟进状态改为前端常量。

## 关键文件速查

| 文件 | 用途 |
|------|------|
| `xiangmu/qianduan/src/App.jsx` | 前端路由注册 |
| `xiangmu/qianduan/src/layouts/MainLayout.jsx` | 菜单配置 |
| `xiangmu/qianduan/src/pages/` | 所有页面组件 |
| `docs/page-refactor/页面审计报告.html` | 交互式审计报告（浏览器打开） |
| `docs/page-refactor/page-decisions.md` | 决策记录 |
| `docs/page-refactor/术语词典.html` | 术语词典 |
| `docs/db-refactor/系统审计报告.html` | 数据库审计报告（联动用） |

## 代码修改规范

- 匹配周围代码风格（引号、缩进、React 模式）
- 删组件前确认无其他引用（用 codegraph 查 callers）
- 修复而非重写，保持最小改动面
- 前端 API 路径统一使用 `/api/xxx` 格式

---

## HTML 报告编辑指南

三个 HTML 报告的数据嵌在 `<script>` 标签中。修改时：

**页面审计报告** — 数据在 `const PAGE_DATA = [...]`，每个页面对象含 `sections[].rows[]`：
```
定位：搜索页面 id（如 P03-01）→ 找到对应的 sections → 找到要改的 row
修改：row.status = 'done' / row.dbCol = 'projects.category_id'
新增：在对应 section 的 rows 数组中追加新对象
```

**系统审计报告** — 数据在 `const modules = [...]`，每张表含 `columns[]`：
```
定位：搜索表名（如 T040 projects）→ 找到 tableStatus
修改：table.tableStatus = 'done'  或  column.colStatus = 'deleted'
```

### ⚠️ 修改标注颜色规范

所有改动必须用颜色标注，让用户一眼看出改了什么：

| 改动类型 | 颜色 | 操作 |
|---------|------|------|
| 🟢 新增列/表 | 绿色 `#16a34a` | `column` 加 `_new: true`，渲染时绿色高亮 |
| 🟠 改名 | 橙色 `#ea580c` | `column.name` 改为新名，加 `_oldName` 保留旧名，渲染时橙色 |
| 🔴 删除 | 红色 `#dc2626` | `column.del: true`（已有），渲染时红色删除线 |
| 🔵 修改描述 | 蓝色 `#2563eb` | `pageReview` 用 `<span style="color:#2563eb">` 包裹新增内容 |

**示例 — 新增列：**
```js
{no:'C11',name:'last_manager_id',cn:'最近客户经理',type:'外键关联',_new:true,rel:'→ users.id（2026-06-14新增）'}
```

**示例 — 改名：**
```js
{no:'C10',name:'customer_manager_id',cn:'客户经理',type:'外键关联',_oldName:'assigned_to',rel:'→ users.id（原名assigned_to）'}
```

**术语词典** — 数据在 `const TERMS = [...]`：
```
定位：搜索 term.name
修改：term.status = 'renamed'  /  term.fieldMap.push(...)
新增：在 TERMS 数组末尾追加新术语对象
```

## 与 db-refactor 的协调规则

```
页面审计发现问题 → 判断问题根因：

  根因是前端代码（读错字段/缺少 API/死按钮）
    → 在 page-refactor 内修复，不切 skill

  根因是后端表结构（列名不对/缺列/多余列）
    → 记录到 page-decisions.md
    → 标记元素 status='🔧待修复(db)'
    → 等 db-refactor 处理到对应表时，手动通知用户同步修复前端

  根因是数据库 + 前端都有问题
    → 先标记 page，等 db-refactor 改完表后回来改前端
```

## "已审计"的定义

一个页面算"已审计"需满足：
1. 所有可见元素（含弹窗按钮）都已列入元素表格
2. 每个元素的 `dbCol` 已追溯到 表.列 级别（或标注"待确认"）
3. 每个元素的 `problem` 已用大白话描述（带具体例子）
4. 每个元素的 `status` 已标记（done / pending / todo）
5. 每个元素的 4 列权限字段已填写（permissionCode / permissionType / visibleRoles）
6. 删掉的字段不再填写：en, src, linkage, issueId

---

## ⚠️ 强制完结检查表（每次改完代码后必须逐项确认，不可跳过）

改完代码后，**必须**按顺序回答以下问题，全部答"是"才算完结：

```
□ 1. 代码改完了吗？（检查 git diff，确认所有文件已改）
□ 2. 页面审计报告更新了吗？（打开 HTML，找到对应元素，改 status + dbCol + 权限4列）
□ 3. 术语词典更新了吗？（如有字段改名，补 fieldMap；如有新概念，加术语条目）
□ 4. page-decisions.md 更新了吗？（对应行的决策和状态）
□ 5. commit 了吗？（格式: fix(page): PXX-X <页面名> — <修复摘要>）
```

**禁止行为：**
- 改完代码直接说"好了"进入下一个任务 ✗
- 承诺"等下一起更新报告" ✗
- 只改代码不改报告 ✗

**当用户问"继续做下一个吗"时 → 先对照检查表确认全部通过，再继续。**
