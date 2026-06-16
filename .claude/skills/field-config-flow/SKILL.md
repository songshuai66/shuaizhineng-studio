---
name: field-config-flow
description: >
  客户字段配置数据流规范 + DB实列优先原则。当用户提到新增客户字段、字段显示设置、设置页同步、
  customer_field_configs、SYSTEM_FIELD_MANIFEST、字段跨设备持久化、
  "设置为什么没生效"、"换电脑设置丢了"、"新字段怎么加"、
  列表需要新列、数据库加字段、ALTER TABLE 时使用此技能。
---

# 字段配置数据流

## DB 实列优先原则

**列表需要新列时，默认在数据库表加实列，不用临时方案凑合。**

| ✅ 做 | ❌ 不做 |
|------|--------|
| `ALTER TABLE ADD COLUMN` | SQL 子查询 JOIN 计算列 |
| 写入逻辑同步维护 | 前端拼凑/JSON 提取 |
| 加入 `CORE_COLUMNS` | 绕过字段系统的 hack |

**为什么：** 实列支持排序、筛选、索引、字段配置系统自动兼容，逻辑简单。

**示例：** `last_manager_id` → 在 `customers` 表加列，和 `customer_manager_id` 同级，而非用 `customer_logs` 子查询。

## 架构原则

```
DB (真源 Source of Truth)
  ↕ 实时同步
localStorage (读缓存层)
  ↕ 即时读写
UI (设置页 / 列表页)
```

- **DB 是唯一真源**，换电脑不丢
- **localStorage 是缓存层**，快速读取
- **实时同步**：用户改动 → localStorage 即时更新 → `syncToApi()` 同步到 DB
- **后端不定义任何字段**，前端 `SYSTEM_FIELD_MANIFEST` 是唯一定义源

## 数据流

### 首次加载（localStorage 为空）

1. `useCustomerFieldConfig` → `GET /customer-field-configs` → 后端返回 DB 中字段列表
2. 对比 `SYSTEM_FIELD_MANIFEST`，检测缺失字段
3. 如有缺失 → `POST /ensure-system-fields` → 写入 DB（INSERT OR IGNORE，幂等）
4. DB 数据写入 localStorage（`display_config_*`、`display_order_*`）

### 用户修改设置

1. `handleToggle` / `handleSortEnd` → localStorage 即时更新
2. `setTimeout(() => syncToApi(), 0)` → `PUT /customer-field-configs/batch` → DB 实时同步
3. 其他端下次访问时从 DB 拉取最新配置

### 后续访问

1. `getDisplayConfig` 优先从 localStorage 读（快）
2. `useCustomerFieldConfig` 仍调 API 获取完整字段列表
3. 无缺失 → 跳过 ensure

### 换电脑

1. 新浏览器 localStorage 为空 → 走首次加载流程
2. DB 已有完整字段 → 重建 localStorage 缓存

## 新增字段步骤

**只需改前端一个地方：**

1. `qianduan/src/config/customerFieldDefaults.js` → `SYSTEM_FIELD_MANIFEST` 加一行：
   ```js
   { field_key: 'new_field', name: '显示名', section: '基本信息' },
   ```

2. 如需表格渲染：`buildCustomerColumns.jsx` → `SPECIAL_RENDERERS` 加渲染器

3. 如需默认排序/显隐：`DEFAULT_PAGE_ORDER` / `DEFAULT_PAGE_CONFIG` 添加

**不用动后端、不用写种子、不用手动迁移。** 前端自动检测并写入 DB。

## 关键文件

| 文件 | 职责 |
|------|------|
| `houduan/src/routes/customerFieldConfigs.js` | GET(返回字段列表), POST /ensure-system-fields(通用写入), PUT /batch(批量更新) |
| `qianduan/src/config/customerFieldDefaults.js` | `SYSTEM_FIELD_MANIFEST` — 系统字段唯一定义源 |
| `qianduan/src/pages/Customers/hooks/useCustomerFieldConfig.jsx` | 字段加载 + 缺失检测 + localStorage 补种 |
| `qianduan/src/pages/Customers/CustomerSettings.jsx` | 设置页，`syncToApi()` 实时同步 |

## 后端接口

### GET /api/customer-field-configs
返回合并后的字段列表（公司默认 + 用户偏好，用户覆盖公司）

### POST /api/customer-field-configs/ensure-system-fields
通用接口，前端检测到缺失字段时调用。请求体：
```json
{ "fields": [{ "field_key": "last_manager_name", "field_label": "最近客户经理", "section": "基本信息" }] }
```
后端做 INSERT OR IGNORE（幂等），不定义任何字段元数据。

### PUT /api/customer-field-configs/batch
设置页每次改动后实时调用，批量更新 sort_order 和 page_config。
