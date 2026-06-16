const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();

// 操作日志辅助函数
function logOperation(db, designId, userId, action, detail = '') {
  try {
    db.prepare(
      'INSERT INTO design_operation_logs (design_id, user_id, action, detail) VALUES (?, ?, ?, ?)'
    ).run(designId, userId, action, detail);
  } catch { /* 日志写入失败不影响主流程 */ }
}

const UPLOAD_DIR = path.join(__dirname, '../../uploads/floorplans');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `plan_${Date.now()}_${Math.random().toString(36).slice(2, 6)}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
    cb(null, allowed.includes(path.extname(file.originalname).toLowerCase()));
  },
});

// GET /api/designs - List designs
router.get('/', (req, res) => {
  const db = req.db;
  const { page = 1, pageSize = 20, customer_id = '', keyword = '', plan_name = '', status = '', business_line = '' } = req.query;
  const offset = (page - 1) * pageSize;

  let where = 'WHERE 1=1';
  const params = [];

  if (customer_id) {
    where += ' AND d.customer_id = ?';
    params.push(customer_id);
  }
  if (keyword) {
    where += ' AND (d.title LIKE ? OR d.address LIKE ? OR c.name LIKE ? OR c.phone LIKE ?)';
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
  }
  if (plan_name) {
    where += ' AND d.title LIKE ?';
    params.push(`%${plan_name}%`);
  }
  if (status) {
    where += ' AND d.status = ?';
    params.push(status);
  }
  if (business_line) {
    where += ' AND d.business_line = ?';
    params.push(business_line);
  }

  const total = db.prepare(`SELECT COUNT(*) as count FROM designs d LEFT JOIN customers c ON d.customer_id = c.id ${where}`).get(...params).count;
  const list = db.prepare(`
    SELECT d.*, c.name as customer_name, c.phone as customer_phone, u.display_name as creator_name
    FROM designs d
    LEFT JOIN customers c ON d.customer_id = c.id
    LEFT JOIN users u ON d.created_by = u.id
    ${where}
    ORDER BY d.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, parseInt(pageSize), offset);

  res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

// GET /api/designs/:id/scale — 获取比例尺
router.get('/:id/scale', (req, res) => {
  const db = req.db;
  const design = db.prepare('SELECT id, scale_ratio FROM designs WHERE id = ?').get(req.params.id);
  if (!design) return res.status(404).json({ code: 404, message: '方案不存在' });
  res.json({ code: 200, data: { scale_ratio: design.scale_ratio || 0 } });
});

// PUT /api/designs/:id/scale — 更新比例尺
router.put('/:id/scale', (req, res) => {
  const db = req.db;
  const { scale_ratio } = req.body;
  if (scale_ratio == null) return res.status(400).json({ code: 400, message: 'scale_ratio is required' });
  db.prepare('UPDATE designs SET scale_ratio = ? WHERE id = ?').run(scale_ratio, req.params.id);
  res.json({ code: 200, message: '比例尺更新成功' });
});

// GET /api/designs/:id - Get design detail
router.get('/:id', (req, res) => {
  const db = req.db;
  const design = db.prepare(`
    SELECT d.*, c.name as customer_name, c.phone as customer_phone, u.display_name as creator_name
    FROM designs d
    LEFT JOIN customers c ON d.customer_id = c.id
    LEFT JOIN users u ON d.created_by = u.id
    WHERE d.id = ?
  `).get(req.params.id);

  if (!design) {
    return res.status(404).json({ code: 404, message: '设计方案不存在' });
  }

  // 解析items JSON
  if (design.items) {
    try { design.items_parsed = JSON.parse(design.items); } catch(e) { design.items_parsed = []; }
  } else {
    design.items_parsed = [];
  }

  // design_view_id
  design.design_view_id = design.design_view_id || null;

  // quote_fees
  design.quote_fees = db.prepare('SELECT * FROM quote_fees WHERE design_id = ? ORDER BY sort_order ASC').all(design.id);

  // rooms + room_sort_order
  try { design.rooms = JSON.parse(design.rooms || '[]'); } catch { design.rooms = []; }
  try { design.roomSortOrder = JSON.parse(design.room_sort_order || '[]'); } catch { design.roomSortOrder = []; }

  res.json({ code: 200, data: design });
});

// POST /api/designs - Create design
router.post('/', (req, res) => {
  const db = req.db;
  const { customer_id, title, address, description, file_path, items, total_price, cost_price, profit_price, status, design_view_id, quote_fees, is_template, discount_percent, discount_mode, rooms, roomSortOrder, design_type } = req.body;

  if (!title) {
    return res.status(400).json({ code: 400, message: '标题不能为空' });
  }

  // 模板脱敏：自动清除客户关联
  let finalCustomerId = customer_id || null;
  if (is_template) {
    finalCustomerId = null;
  }

  const itemsJson = items ? (typeof items === 'string' ? items : JSON.stringify(items)) : null;

  // 生成方案编号 FA-YYYYMMDD-NNN
  const today = new Date().toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' }).replace(/\//g, '');
  const y = today.slice(0, 4); const m = today.slice(4, 6); const d = today.slice(6, 8);
  const dateStr = `${y}${m}${d}`;
  const prefix = `FA-${dateStr}-`;
  const todayCount = (db.prepare(
    "SELECT COUNT(*) AS cnt FROM designs WHERE design_no LIKE ?"
  ).get(prefix + '%') || {}).cnt || 0;
  const designNo = prefix + String(todayCount + 1).padStart(3, '0');

  const designType = design_type || 'quote';

  const result = db.prepare(`
    INSERT INTO designs (customer_id, title, address, description, file_path, items, total_price, cost_price, profit_price, status, design_view_id, created_by, discount_percent, discount_mode, rooms, room_sort_order, design_no, design_type)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(finalCustomerId, title, address || '', description || '', file_path || '', itemsJson, total_price || 0, cost_price || 0, profit_price || 0, status || '草稿', design_view_id || null, req.user.id, discount_percent ?? 100, discount_mode || 'unified', rooms ? JSON.stringify(rooms) : '[]', roomSortOrder ? JSON.stringify(roomSortOrder) : '[]', designNo, designType);

  // 写入 quote_fees
  if (quote_fees && quote_fees.length > 0) {
    const insertFee = db.prepare('INSERT INTO quote_fees (design_id, fee_name, fee_type, fee_value, sort_order) VALUES (?, ?, ?, ?, ?)');
    for (const f of quote_fees) insertFee.run(result.lastInsertRowid, f.fee_name, f.fee_type, f.fee_value, f.sort_order || 0);
  }

  logOperation(db, result.lastInsertRowid, req.user.id, 'create', designNo);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/designs/:id - Update design
router.put('/:id', (req, res) => {
  const db = req.db;
  const currentDesign = db.prepare('SELECT * FROM designs WHERE id = ?').get(req.params.id);
  if (!currentDesign) return res.status(404).json({ code: 404, message: '设计方案不存在' });

  const body = req.body;
  const itemsJson = body.items ? (typeof body.items === 'string' ? body.items : JSON.stringify(body.items)) : currentDesign.items;
  const has = (key) => key in body;

  // 事务包装：保证 UPDATE + quote_fees 替换的原子性
  const updateTransaction = db.transaction(() => {
    db.prepare(`
      UPDATE designs SET
        customer_id = ?, title = ?, address = ?, description = ?, file_path = ?,
        items = ?, total_price = ?, cost_price = ?, profit_price = ?,
        status = ?, design_view_id = ?, hide_model = ?,
        discount_percent = ?, discount_mode = ?,
        rooms = ?, room_sort_order = ?,
        design_type = ?,
        updated_at = bjnow()
      WHERE id = ?
    `).run(
      has('customer_id') ? (body.customer_id || null) : currentDesign.customer_id,
      has('title') ? body.title : currentDesign.title,
      has('address') ? (body.address || '') : currentDesign.address,
      has('description') ? (body.description || '') : currentDesign.description,
      has('file_path') ? (body.file_path || '') : currentDesign.file_path,
      itemsJson,
      has('total_price') ? (body.total_price || 0) : currentDesign.total_price,
      has('cost_price') ? (body.cost_price || 0) : currentDesign.cost_price,
      has('profit_price') ? (body.profit_price || 0) : currentDesign.profit_price,
      has('status') ? (body.status || currentDesign.status) : currentDesign.status,
      has('design_view_id') ? (body.design_view_id || null) : currentDesign.design_view_id,
      has('hide_model') ? (body.hide_model ?? 0) : currentDesign.hide_model,
      has('discount_percent') ? (body.discount_percent ?? 100) : currentDesign.discount_percent,
      has('discount_mode') ? (body.discount_mode || 'unified') : currentDesign.discount_mode,
      has('rooms') ? (body.rooms ? JSON.stringify(body.rooms) : '[]') : currentDesign.rooms,
      has('roomSortOrder') ? (body.roomSortOrder ? JSON.stringify(body.roomSortOrder) : '[]') : currentDesign.room_sort_order,
      has('design_type') ? body.design_type : currentDesign.design_type || 'quote',
      req.params.id
    );

    // 替换 quote_fees
    const quoteFees = body.quote_fees;
    db.prepare('DELETE FROM quote_fees WHERE design_id = ?').run(req.params.id);
    if (quoteFees && quoteFees.length > 0) {
      const insertFee = db.prepare('INSERT INTO quote_fees (design_id, fee_name, fee_type, fee_value, sort_order) VALUES (?, ?, ?, ?, ?)');
      for (const f of quoteFees) insertFee.run(req.params.id, f.fee_name, f.fee_type, f.fee_value, f.sort_order || 0);
    }
  });

  try {
    updateTransaction();
    logOperation(db, req.params.id, req.user.id, 'update', body.title || '');
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    console.error('更新设计方案失败', err);
    res.status(500).json({ code: 500, message: '更新失败' });
  }
});

// POST /api/designs/upload-plan - Upload floor plan image
router.post('/upload-plan', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ code: 400, message: '请选择文件' });
  const url = '/uploads/floorplans/' + req.file.filename;
  res.json({ code: 200, message: '上传成功', data: { url, filename: req.file.filename } });
});

// 导览页素材上传
const INTRO_UPLOAD_DIR = path.join(__dirname, '../../uploads/intro-images');
if (!fs.existsSync(INTRO_UPLOAD_DIR)) fs.mkdirSync(INTRO_UPLOAD_DIR, { recursive: true });
const introUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, INTRO_UPLOAD_DIR),
    filename: (req, file, cb) => cb(null, `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${file.originalname}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
});

// POST /api/designs/upload-intro-image - 导览页素材上传
router.post('/upload-intro-image', introUpload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ code: 400, message: '请选择文件' });
  const url = '/uploads/intro-images/' + req.file.filename;
  res.json({ code: 200, message: '上传成功', data: { url, filename: req.file.filename } });
});

// DELETE /api/designs/:id - Delete design
router.delete('/:id', (req, res) => {
  const db = req.db;
  const existing = db.prepare('SELECT id, title FROM designs WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ code: 404, message: '方案不存在' });
  const designId = req.params.id;
  logOperation(db, designId, req.user.id, 'delete', existing.title || '');
  const deleteAll = db.transaction(() => {
    db.prepare('DELETE FROM design_drafts WHERE design_id = ?').run(designId);
    db.prepare('DELETE FROM designs WHERE id = ?').run(designId);
  });
  deleteAll();
  res.json({ code: 200, message: '删除成功' });
});

// POST /api/designs/:id/convert-to-project — 方案一键转为项目
router.post('/:id/convert-to-project', (req, res) => {
  const db = req.db;
  const design = db.prepare('SELECT * FROM designs WHERE id = ?').get(req.params.id);
  if (!design) return res.status(404).json({ code: 404, message: '方案不存在' });

  if (!design.customer_id) {
    return res.status(400).json({ code: 400, message: '方案未关联客户，无法转化为项目。请先在方案中关联客户。' });
  }

  const customer = db.prepare('SELECT id, name, address, business_category FROM customers WHERE id = ?').get(design.customer_id);
  if (!customer) return res.status(404).json({ code: 404, message: '关联客户不存在' });

  // 检查是否已转化过（同一设计不重复转）
  const existing = db.prepare(
    "SELECT id FROM projects WHERE name = ? AND customer_id = ?"
  ).get(design.title, design.customer_id);
  if (existing) {
    return res.status(409).json({ code: 409, message: '该方案已转化为项目', data: { project_id: existing.id } });
  }

  const convert = db.transaction(() => {
    // 生成项目编号
    const count = db.prepare('SELECT COUNT(*) as c FROM projects').get().c;
    const projectNo = `PRJ${String(count + 1).padStart(4, '0')}`;

    const bl = customer.business_line || '智能整装';

    const result = db.prepare(`
      INSERT INTO projects (customer_id, name, project_no, description, address, status, contract_price, design_price, total_price, business_line, created_by)
      VALUES (?, ?, ?, ?, ?, '待启动', ?, ?, ?, ?, ?)
    `).run(
      design.customer_id,
      design.title,
      projectNo,
      design.description || '',
      customer.address || design.address || '',
      design.total_price || 0,
      design.total_price || 0,
      design.total_price || 0,
      bl,
      req.user.id
    );

    const projectId = result.lastInsertRowid;

    // 从通用模板自动生成项目节点
    const stages = db.prepare(
      "SELECT * FROM service_status_templates WHERE business_line = ? AND parent_type = 'business_line' AND status = 1 ORDER BY sort_order"
    ).all(bl);
    if (stages.length > 0) {
      const insertNode = db.prepare(
        "INSERT INTO project_nodes (project_id, name, sort_order, status, estimated_days) VALUES (?, ?, ?, '未开始', 7)"
      );
      for (const s of stages) {
        insertNode.run(projectId, s.node_name, s.sort_order);
      }
    }

    // 记录日志
    logOperation(db, design.id, req.user.id, 'convert_to_project', `→ PRJ ${projectNo}`);

    return { projectId, projectNo };
  });

  const { projectId, projectNo } = convert();
  res.json({ code: 200, message: '转化成功', data: { project_id: projectId, project_no: projectNo } });
});

module.exports = router;
