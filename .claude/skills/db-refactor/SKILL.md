---
name: db-refactor
description: "数据库逐表梳理与重构。当用户说'继续数据库梳理'、'数据库重构'、'审表'、'逐表决策'、'梳理数据库'、'改表结构'、'合并表格'时触发。按表逐个分析结构→决策→确认→执行（改DB+路由+前端+联动）→更新三个HTML审计报告状态标记。"
---

# 数据库逐表梳理与重构

## 核心原则

决策一张表 → 确认 → 立即一条龙执行 → 验证 → commit。不留尾巴。

---

## 工作流（六步 + 三个强制检查点）

### 第一步：逐表分析

对当前表做完整分析：

1. **表结构** — 从 `init.js` 读取 CREATE TABLE，列出所有列及类型
2. **代码引用** — 用 codegraph 查路由引用、前端引用、FK 关联
3. **⚠️ 强制：跨表断链检查** — 执行 `codegraph_impact` 查完整影响链：
   - 删表：确认无其他路由/前端仍在引用
   - 删列：确认所有引用方都会同步修改
   - 改名：确认所有 JOIN/WHERE 中的旧名都找到
4. **⚠️ 强制：前端全量 caller 扫描** — 用 codegraph 查该表/列的全部前端引用：
   - 不只是主页面，包括子组件、hooks、utils
   - 列出完整清单给用户确认，防止遗漏
5. **问题诊断** — 幽灵列（无引用）、死代码（无路由/无菜单/无权限）、冗余中间层、命名不一致
6. **决策建议** — 保留/删除/改名/合并，给出清晰理由 + 影响面清单

### 第二步：用户确认

用 AskUserQuestion 给出选项，默认选项为"确认执行"。选项格式：
- 确认执行 (Recommended) — 列出具体改动文件清单
- 先跳过 — 暂时不处理

### 第三步：立即执行（确认后）

一次性完成所有层面的修改：

**⚠️ 强制：执行前确认当前 init 文件**
- 检查 `app.js` 当前加载的是 `init.js`（旧版）还是 `init_v2.js`（新版）
- 如果已切换到 `init_v2.js`：改表 = 直接修改 `init_v2.js` 中的 CREATE TABLE 语句
- 如果仍在用 `init.js`：改表 = 在末尾追加迁移版本（按旧规则）
- **当前项目状态：init_v2.js 已切换为活跃建表文件**，dbRouter.js 加载 initV2，旧 init.js 只读保留

**DB 层：**
- 改表时直接修改 `init_v2.js` 中对应表的 CREATE TABLE 列清单
- 删列 → 从列清单中移除
- 改名 → 在列清单中改字段名
- 新增列 → 追加到列清单
- 不需要 ALTER TABLE / 迁移版本号，因为每次重建数据库都是全新 CREATE

**路由层：**
- 删表 → 删对应 `routes/*.js` 文件
- 改列 → 修改路由中的 SQL 查询（SELECT/INSERT/UPDATE/WHERE/JOIN）
- 在 `app.js` 中去掉已删路由的 require 和 use

**前端层：**
- 按第一步的 caller 清单逐文件修改，不遗漏
- 删表 → 删对应 `pages/*.jsx` 和关联的 hooks/components
- 改列 → 修改前端读取字段名、表格列定义、表单字段
- 检查 `App.jsx` 路由注册和 `MainLayout.jsx` 菜单项

**联动层：**
- 权限：检查 `permission.js` 和路由中的权限中间件
- 功能开关：检查 `featureFlag.js`

### 第四步：更新三个报告（强制自检）

修改完成后，更新三个 HTML 报告。**更新后逐项自检：**

> "系统审计报告 ✓ / 页面审计报告 ✓ / 术语词典 ✓"

| 报告 | 路径 | 更新内容 |
|------|------|----------|
| 系统审计报告 | `docs/db-refactor/系统审计报告.html` | 对应表的 `tableStatus` + 每列的 `colStatus` |
| 页面审计报告 | `docs/page-refactor/页面审计报告.html` | 受影响页面元素的 `status` + `dbCol` |
| 术语词典 | `docs/page-refactor/术语词典.html` | 改名映射 `fieldMap` + `status` |

### 第五步：验证 + commit

**⚠️ 强制：验证步骤**
1. 启动后端服务，确认无启动报错
2. 打开受影响的前端页面，确认关键按钮/列表能正常加载
3. 如果验证失败 → 修复 → 重新验证 → 通过后再 commit

**⚠️ 强制：commit 步骤**
- 每张表改完立即 `git add -p` + commit，不堆着
- commit message 格式：`feat(db): T0XX <表名> — <决策摘要>`
- 这样后悔时只需 `git revert` 一个 commit

### 第六步：进入下一张表

循环回到第一步。处理下一张表前，先检查记忆文件确认当前进度。

---

## 状态标记体系

| 标记 | 含义 | 用于 |
|------|------|------|
| ✅ 已解决 | 改动已执行+验证通过+已commit | tableStatus / colStatus |
| 🔧 待执行 | 已决策但代码未改 | tableStatus |
| ⏳ 待决策 | 尚未分析 | tableStatus |
| ❌ 已删除 | 表/列已移除 | tableStatus / colStatus |

---

## 已知缺陷 & 应对

| 缺陷 | 应对 |
|------|------|
| 缺乏全局视角（后面的改动可能推翻前面的决策） | 第一步强制做 codegraph_impact 跨表检查；前后矛盾的决策在发现时立即修正 |
| 决策后悔成本高（已改多文件） | 第三步执行完立即 git commit，单表回滚只需 revert 一个 commit |
| 三个报告靠人工同步可能过期 | 第四步强制自检清单，漏一个就补 |
| 前端遗漏（改了主页面漏了子组件） | 第一步强制 codegraph 全量 caller 扫描，列清单确认 |
| 迁移版本碎片化（64张表=64个版本） | 小改动（删列/改名）合并到同一版本；大改动（删表/合并）独立版本 |
| 无验证可能带 bug 往前走 | 第六步强制启动服务+验证关键页面，不通过不 commit |

---

## init_v2.js 维护规则

```
init_v2.js 是全新的干净建表文件（非版本号迁移）：
  ├─ 改表结构 → 直接修改该表 CREATE TABLE 中的列清单
  ├─ 删表 → 删除整个 CREATE TABLE 块（包括注释）
  ├─ 新增表 → 在对应模块区追加 CREATE TABLE 块
  └─ 种子数据 → 在文件底部种子数据区添加 INSERT 语句

每次改完 init_v2.js 后：
  1. 删旧数据库 → 启动服务 → 重建（验证建表无报错）
  2. 如果需要保留测试数据，可以先不重建，等批量修改完再统一重建
```

## 验证命令

```bash
# 重建数据库（init_v2.js 模式）
rm -f xiangmu/houduan/data/smarthome.db
cd xiangmu/houduan && node -e "const {initV2}=require('./src/db/init_v2');const D=require('better-sqlite3');const d=new D('./data/smarthome.db');initV2(d);console.log('OK')"

# 启动后端验证
cd xiangmu/houduan && npm start
```

## 表处理顺序

按模块顺序处理，模块内按编号顺序：
```
客户(T001-T005) → 产品(T007-T015) → 方案/设计(T016-T025)
→ 报价(T026-T027) → 装修报价(T028-T039) → 项目管理(T040-T053)
→ 合同(T054-T057) → 服务/售后(T058-T061) → 财务(T062-T069)
→ 库存/采购(T070-T075) → 用户/权限/组织(T076-T084) → 字典/配置/其他(T085-T092)
```

处理下一张表前，先检查记忆文件确认当前进度，找到"下一个待决策"的表编号。

---

## 关键文件速查

| 文件 | 用途 |
|------|------|
| `xiangmu/houduan/src/db/init.js` | 旧迁移定义（只读参考，不删） |
| `xiangmu/houduan/src/db/init_v2.js` | **新干净建表文件（当前工作目标）** |
| `xiangmu/houduan/src/app.js` | 路由挂载 |
| `xiangmu/houduan/src/middleware/permission.js` | 权限定义 |
| `xiangmu/houduan/src/middleware/featureFlag.js` | 功能开关 |
| `xiangmu/qianduan/src/App.jsx` | 前端路由 |
| `xiangmu/qianduan/src/layouts/MainLayout.jsx` | 菜单配置 |
| `docs/db-refactor/系统审计报告.html` | 交互式审计报告（浏览器打开）— 唯一决策记录 |
| `docs/page-refactor/页面审计报告.html` | 页面审计报告 |
| `docs/page-refactor/术语词典.html` | 术语词典 |

## HTML 报告修改标注规范

所有改动必须用颜色标注，让用户一眼看出改了什么：

| 改动类型 | 颜色 | 操作 |
|---------|------|------|
| 🟢 新增列/表 | 绿色 `#16a34a` | `column` 加 `_new: true` |
| 🟠 改名 | 橙色 `#ea580c` | `column.name` 改新名，加 `_oldName` 保留旧名 |
| 🔴 删除 | 红色 `#dc2626` | `column.del: true`（已有机制） |
| 🔵 修改描述 | 蓝色 `#2563eb` | `pageReview` 新增内容用 `<span style="color:#2563eb">` 包裹 |

**示例 — 新增列：**
```js
{no:'C11',name:'last_manager_id',cn:'最近客户经理',type:'外键关联',_new:true,rel:'→ users.id（2026-06-14新增）'}
```

**示例 — 改名：**
```js
{no:'C10',name:'customer_manager_id',cn:'客户经理',type:'外键关联',_oldName:'assigned_to',rel:'→ users.id（原名assigned_to）'}
```

## 代码修改规范

- 匹配周围代码风格（引号、缩进、注释密度）
- 删文件前确认无其他引用
- 表结构修改直接改 `init_v2.js` 中的 CREATE TABLE 列清单，不用 ALTER TABLE

---

## ⚠️ 强制完结检查表（每次改完代码后必须逐项确认，不可跳过）

改完代码后，**必须**按顺序回答以下 5 个问题，全部答"是"才算完结：

```
□ 1. 代码改完了吗？（DB/路由/前端/联动所有文件）
□ 2. 系统审计报告更新了吗？（tableStatus + colStatus）
□ 3. 页面审计报告更新了吗？（受影响元素 status + dbCol）
□ 4. 术语词典更新了吗？（如需改名/新概念）
□ 5. commit 了吗？（格式: feat(db): T0XX <表名> — <决策摘要>）
```

**禁止行为：**
- 改完代码直接说"好了"进入下一张表 ✗
- 承诺"等下一起更新报告" ✗
- 只改代码不改报告 ✗

**当用户问"继续下一张表吗"时 → 先对照检查表确认 5 项全通过，再继续。**
