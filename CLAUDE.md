# 墅爱智装工作室版 — 项目启动指令

每次对话开始时，先读取记忆索引：`C:\Users\songs\.claude\projects\F--shuaizhineng-studio\memory\MEMORY.md`

---

## 项目定位

面向 3-5 人小型设计装修工作室，无权限体系，单人登录即可使用全部功能。
母项目 `shuaizhineng`（完整版，`F:\shuaizhineng`）为只读参考源。

---

## Skill 调用规则

### 项目级（本仓库专用，按场景触发）

| Skill | 何时调用 |
|-------|---------|
| `page-refactor` | 前端页面审计——逐元素检查按钮联动、字段绑定、数据显隐、搜索/排序/分页是否正常 |
| `db-refactor` | 数据库改动——加表、改表结构、迁移决策 |
| `field-config-flow` | 字段配置——列表需要新列、字段显隐设置、设置页同步、**列表加列默认走 DB 实列** |

### 用户级（全局，按阶段触发）

| 阶段 | Skill | 触发条件 |
|------|-------|---------|
| 需求 | `brainstorming` | 任何新功能、新组件、改行为之前 |
| 设计 | `writing-plans` | 多步骤任务执行前 |
| 编码 | `karpathy-guidelines` | 每次写代码前 |
| 编码(UI) | `frontend-design` | 写前端页面/组件/样式 |
| 查代码 | `codegraph` | 快速定位符号、调用链、影响范围 |
| 审查 | `receiving-code-review` | 收到 review 意见后 |
| 决策 | `idea-recorder` | 记录重要架构决策 |
| 文档 | `humanizer-zh` / `md2docx` / `web-extractor` | 润色中文 / 生成 Word / 抓网页 |

---

## 工作流

**先审后修：逐元素审计页面**

```
page-refactor 审计页面 → 输出问题清单 → 分类
  ├─ 前端问题（按钮/交互/样式）→ frontend-design + karpathy-guidelines
  ├─ 数据问题（字段值/数据源） → codegraph trace → field-config-flow / db-refactor
  └─ 配置问题（显隐/排序/搜索）→ field-config-flow
         │
         ▼ 修改代码完成后，强制同步三个报告
```

### ⚠️ 修改完成后必须同步更新三个 HTML 报告

```
□ docs/page-refactor/页面审计报告.html   — status + dbCol
□ docs/page-refactor/术语词典.html       — 字段改名映射 + 新术语
□ docs/db-refactor/系统审计报告.html     — 表/列状态（涉及 DB 改动时）
```

**禁止改完代码直接说"好了"。三个报告不同步不算完。**

---

## 与母项目的关系

- 母项目 `F:\shuaizhineng` → **只读参考**，不修改
- 从母项目精选搬运代码，独立发展
- 设计文档：`docs/superpowers/specs/2026-06-16-shuaizhi-studio-design.md`

## 编码规范

- 先出方案再执行，确认方式给选项，默认"确认执行"
- 所有表格表头和内容单元格尽可能居中显示，长文本/图片列可左对齐
- 没明确确认不准删数据库任何内容
- 操作按钮默认放标题左侧，`display: flex; align-items: center; gap: N`
