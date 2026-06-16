const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const multer = require('multer');

// ============ 文件上传配置 ============
const UPLOAD_DIR = path.join(__dirname, '../../uploads/vouchers');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `voucher_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.pdf', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext) || file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('仅支持图片和PDF文件'));
  },
});

// ============ 模拟OCR识别 ============
function simulateOCR(fileName, mimeType) {
  // 模拟OCR识别结果 - 根据文件名和类型生成
  const categories = ['人工费', '材料费', '设备采购', '运输费', '外包费'];
  const suppliers = ['成都鑫达建材', '四川伟力水电', '鑫鹏装饰材料', '华南五金', '永固防水材料', '宏达物流'];
  const invoiceTypes = ['增值税普通发票', '增值税专用发票', '收据'];

  const cat = categories[Math.floor(Math.random() * categories.length)];
  const supplier = suppliers[Math.floor(Math.random() * suppliers.length)];
  const invType = invoiceTypes[Math.floor(Math.random() * invoiceTypes.length)];
  const amount = (Math.random() * 15000 + 500).toFixed(2);
  const tax = (amount * (invType.includes('专用') ? 0.09 : 0.03)).toFixed(2);
  const confidence = (0.75 + Math.random() * 0.23).toFixed(2);

  const result = {
    expense_category: cat,
    expense_name: `${cat}-${supplier}`,
    amount: parseFloat(amount),
    tax_amount: parseFloat(tax),
    total_cost: parseFloat(amount) + parseFloat(tax),
    supplier_name: supplier,
    invoice_type: invType,
    invoice_number: `FP${new Date().getFullYear()}${String(Math.floor(Math.random() * 99999999)).padStart(8, '0')}`,
    expense_on: new Date().toISOString().split('T')[0],
    confidence: parseFloat(confidence),
  };

  return result;
}

// ============ GET /api/project-expenses ============
router.get('/', (req, res) => {
  const db = req.db;
  const { project_id, page = 1, pageSize = 20, expense_category = '', business_line = '', approval_status = '', payment_status = '' } = req.query;
  const offset = (page - 1) * pageSize;
  let where = 'WHERE 1=1';
  const params = [];
  if (project_id) { where += ' AND pe.project_id = ?'; params.push(project_id); }
  if (expense_category) { where += ' AND pe.expense_category = ?'; params.push(expense_category); }
  if (business_line) { where += ' AND pe.business_line = ?'; params.push(business_line); }
  if (approval_status) { where += ' AND pe.approval_status = ?'; params.push(approval_status); }
  if (payment_status) { where += ' AND pe.payment_status = ?'; params.push(payment_status); }

  const total = db.prepare(`SELECT COUNT(*) as count FROM project_expenses pe ${where}`).get(...params).count;
  const list = db.prepare(`SELECT pe.*, pn.name as node_name, p.name as project_name FROM project_expenses pe LEFT JOIN project_nodes pn ON pe.node_id = pn.id LEFT JOIN projects p ON pe.project_id = p.id ${where} ORDER BY pe.created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(pageSize), offset);

  // 为每条支出加载凭证数量
  if (list.length > 0) {
    const ids = list.map(e => e.id);
    const voucherCounts = db.prepare(`SELECT expense_id, COUNT(*) as cnt FROM expense_vouchers WHERE expense_id IN (${ids.map(() => '?').join(',')}) GROUP BY expense_id`).all(...ids);
    const vMap = {};
    voucherCounts.forEach(v => vMap[v.expense_id] = v.cnt);
    list.forEach(e => e.voucher_count = vMap[e.id] || 0);
  }

  // 汇总统计
  let summaryWhere = 'WHERE 1=1';
  const sParams = [];
  if (project_id) { summaryWhere += ' AND project_id = ?'; sParams.push(project_id); }
  const summary = db.prepare(`SELECT expense_category, COUNT(*) as count, SUM(amount) as total_price, SUM(tax_amount) as total_tax FROM project_expenses ${summaryWhere} GROUP BY expense_category`).all(...sParams);

  // 总计
  const totals = db.prepare(`SELECT COUNT(*) as total_count, COALESCE(SUM(amount),0) as total_price, COALESCE(SUM(tax_amount),0) as total_tax, COALESCE(SUM(total_cost),0) as total_with_tax FROM project_expenses ${summaryWhere}`).all(...sParams)[0];

  res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize), summary, totals } });
});

// ============ GET /api/project-expenses/:id (含凭证) ============
router.get('/:id', (req, res) => {
  const db = req.db;
  const item = db.prepare('SELECT pe.*, pn.name as node_name, p.name as project_name FROM project_expenses pe LEFT JOIN project_nodes pn ON pe.node_id = pn.id LEFT JOIN projects p ON pe.project_id = p.id WHERE pe.id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ code: 404, message: '支出记录不存在' });
  // 加载凭证
  item.vouchers = db.prepare('SELECT * FROM expense_vouchers WHERE expense_id = ? ORDER BY sort_order, created_at').all(req.params.id);
  res.json({ code: 200, data: item });
});

// ============ POST /api/project-expenses (创建支出) ============
router.post('/', (req, res) => {
  const db = req.db;
  const {
    project_id, node_id, expense_category, expense_name,
    unit_price, quantity, amount, expense_on,
    remark, business_line,
    ocr_text, ocr_status, ocr_confidence,
    invoice_number, invoice_type, supplier_name,
    tax_amount, total_cost, payment_status, payment_date,
  } = req.body;

  if (!project_id || !expense_category || !expense_name) {
    return res.status(400).json({ code: 400, message: '缺少必填字段' });
  }

  const calcAmount = amount || (unit_price || 0) * (quantity || 1);
  const calcTax = tax_amount || 0;
  const calcTotal = total_cost || (calcAmount + calcTax);

  const result = db.prepare(`
    INSERT INTO project_expenses (
      project_id, node_id, expense_category, expense_name,
      unit_price, quantity, amount, expense_on,
      remark, business_line, created_by,
      ocr_text, ocr_status, ocr_confidence,
      invoice_number, invoice_type, supplier_name,
      tax_amount, total_cost, payment_status, payment_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    project_id, node_id || null, expense_category, expense_name,
    unit_price || 0, quantity || 1, calcAmount, expense_on,
    remark, business_line || null, req.user?.id,
    ocr_text || null, ocr_status || '未识别', ocr_confidence || 0,
    invoice_number || null, invoice_type || null, supplier_name || null,
    calcTax, calcTotal, payment_status || '未付款', payment_date || null
  );

  const expenseId = result.lastInsertRowid;

  // 更新项目总成本
  updateProjectTotalCost(db, project_id);

  // 更新节点实际成本
  if (node_id) updateNodeActualCost(db, node_id);

  res.json({ code: 200, message: '创建成功', data: { id: expenseId } });
});

// ============ PUT /api/project-expenses/:id (更新支出) ============
router.put('/:id', (req, res) => {
  const db = req.db;
  const expense = db.prepare('SELECT * FROM project_expenses WHERE id = ?').get(req.params.id);
  if (!expense) return res.status(404).json({ code: 404, message: '支出记录不存在' });

  const {
    node_id, expense_category, expense_name,
    unit_price, quantity, amount, expense_on,
    remark, business_line,
    invoice_number, invoice_type, supplier_name,
    tax_amount, total_cost, payment_status, payment_date,
  } = req.body;

  const calcAmount = amount || (unit_price || 0) * (quantity || 1);
  const calcTax = tax_amount || 0;
  const calcTotal = total_cost || (calcAmount + calcTax);

  db.prepare(`
    UPDATE project_expenses SET
      node_id=?, expense_category=?, expense_name=?,
      unit_price=?, quantity=?, amount=?, expense_on=?,
      remark=?, business_line=?, updated_at=CURRENT_TIMESTAMP,
      invoice_number=?, invoice_type=?, supplier_name=?,
      tax_amount=?, total_cost=?, payment_status=?, payment_date=?
    WHERE id=?
  `).run(
    node_id ?? expense.node_id, expense_category ?? expense.expense_category, expense_name ?? expense.expense_name,
    unit_price ?? expense.unit_price, quantity ?? expense.quantity, calcAmount, expense_on ?? expense.expense_on,
    remark ?? expense.remark, business_line ?? expense.business_line,
    invoice_number ?? expense.invoice_number, invoice_type ?? expense.invoice_type, supplier_name ?? expense.supplier_name,
    calcTax, calcTotal, payment_status ?? expense.payment_status, payment_date ?? expense.payment_date,
    req.params.id
  );

  updateProjectTotalCost(db, expense.project_id);
  if (expense.node_id) updateNodeActualCost(db, expense.node_id);
  if (node_id && node_id !== expense.node_id) updateNodeActualCost(db, node_id);

  res.json({ code: 200, message: '更新成功' });
});

// ============ DELETE /api/project-expenses/:id ============
router.delete('/:id', (req, res) => {
  const db = req.db;
  const expense = db.prepare('SELECT * FROM project_expenses WHERE id = ?').get(req.params.id);
  if (!expense) return res.status(404).json({ code: 404, message: '支出记录不存在' });

  // 删除凭证文件
  const vouchers = db.prepare('SELECT * FROM expense_vouchers WHERE expense_id = ?').all(req.params.id);
  for (const v of vouchers) {
    try { if (fs.existsSync(v.file_path)) fs.unlinkSync(v.file_path); } catch {}
    try { if (v.thumbnail_path && fs.existsSync(v.thumbnail_path)) fs.unlinkSync(v.thumbnail_path); } catch {}
  }
  db.prepare('DELETE FROM expense_vouchers WHERE expense_id = ?').run(req.params.id);
  db.prepare('DELETE FROM project_expenses WHERE id = ?').run(req.params.id);

  updateProjectTotalCost(db, expense.project_id);
  if (expense.node_id) updateNodeActualCost(db, expense.node_id);

  res.json({ code: 200, message: '删除成功' });
});

// ============ POST /api/project-expenses/:id/approve (审批) ============
router.post('/:id/approve', async (req, res) => {
  const db = req.db;
  const { action, reject_reason } = req.body; // action: 'approve' | 'reject'
  const expense = db.prepare('SELECT * FROM project_expenses WHERE id = ?').get(req.params.id);
  if (!expense) return res.status(404).json({ code: 404, message: '支出记录不存在' });

  if (action === 'approve') {
    db.prepare('UPDATE project_expenses SET approval_status = ?, approved_by = ?, approved_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run('已通过', req.user?.id, req.params.id);

    // 审批通过 → 自动记账
    try {
      const project = expense.project_id ? db.prepare('SELECT name FROM projects WHERE id = ?').get(expense.project_id) : null;
      await fetch(`http://localhost:${process.env.PORT || 3001}/api/finance/entry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': req.headers.authorization },
        body: JSON.stringify({
          type: 'expense',
          amount: expense.total_cost || expense.amount || 0,
          category: '项目支出',
          reference_type: 'expense',
          reference_id: expense.id,
          reference_no: `EXP-${expense.id}`,
          project_id: expense.project_id,
          counterparty: expense.supplier_name || '',
          summary: `${project?.name || ''} - ${expense.expense_name || '支出'}`,
          transaction_on: expense.expense_on || new Date().toISOString().slice(0, 10)
        })
      });
    } catch (e) {
      console.error('Auto finance entry failed (expense):', e.message);
    }

    res.json({ code: 200, message: '审批通过' });
  } else if (action === 'reject') {
    db.prepare('UPDATE project_expenses SET approval_status = ?, reject_reason = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run('已驳回', reject_reason || '未说明原因', req.params.id);
    res.json({ code: 200, message: '已驳回' });
  } else {
    res.status(400).json({ code: 400, message: '无效操作' });
  }
});

// ============ POST /api/project-expenses/:id/withdraw (撤回) ============
router.post('/:id/withdraw', (req, res) => {
  const db = req.db;
  db.prepare('UPDATE project_expenses SET approval_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run('已撤回', req.params.id);
  res.json({ code: 200, message: '已撤回' });
});

// ============ POST /api/project-expenses/:id/vouchers (上传凭证) ============
router.post('/:id/vouchers', upload.array('files', 10), (req, res) => {
  const db = req.db;
  const expense = db.prepare('SELECT * FROM project_expenses WHERE id = ?').get(req.params.id);
  if (!expense) return res.status(404).json({ code: 404, message: '支出记录不存在' });

  const files = req.files || [];
  const uploadType = req.body.upload_type || 'receipt';
  const results = [];

  for (const file of files) {
    const result = db.prepare(`
      INSERT INTO expense_vouchers (expense_id, file_name, file_path, file_size, file_type, mime_type, upload_type, sort_order, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      parseInt(req.params.id), file.originalname, file.path, file.size,
      path.extname(file.originalname).replace('.', ''), file.mimetype,
      uploadType, results.length, req.user?.id
    );
    results.push({ id: result.lastInsertRowid, file_name: file.originalname, file_path: file.path });
  }

  // 更新 vouchers 标记
  const voucherCount = db.prepare('SELECT COUNT(*) as c FROM expense_vouchers WHERE expense_id = ?').get(req.params.id).c;
  db.prepare('UPDATE project_expenses SET vouchers = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(`${voucherCount}个凭证`, req.params.id);

  res.json({ code: 200, message: `成功上传${files.length}个凭证`, data: results });
});

// ============ GET /api/project-expenses/:id/vouchers (获取凭证列表) ============
router.get('/:id/vouchers', (req, res) => {
  const db = req.db;
  const vouchers = db.prepare('SELECT * FROM expense_vouchers WHERE expense_id = ? ORDER BY sort_order, created_at').all(req.params.id);
  res.json({ code: 200, data: vouchers });
});

// ============ DELETE /api/project-expenses/:expenseId/vouchers/:voucherId (删除凭证) ============
router.delete('/:expenseId/vouchers/:voucherId', (req, res) => {
  const db = req.db;
  const voucher = db.prepare('SELECT * FROM expense_vouchers WHERE id = ? AND expense_id = ?').get(req.params.voucherId, req.params.expenseId);
  if (!voucher) return res.status(404).json({ code: 404, message: '凭证不存在' });
  try { if (fs.existsSync(voucher.file_path)) fs.unlinkSync(voucher.file_path); } catch {}
  try { if (voucher.thumbnail_path && fs.existsSync(voucher.thumbnail_path)) fs.unlinkSync(voucher.thumbnail_path); } catch {}
  db.prepare('DELETE FROM expense_vouchers WHERE id = ?').run(req.params.voucherId);
  res.json({ code: 200, message: '凭证已删除' });
});

// ============ POST /api/project-expenses/ocr (OCR识别 - 上传文件并识别) ============
router.post('/ocr', upload.single('file'), (req, res) => {
  try {
    const file = req.file;
    if (!file) return res.status(400).json({ code: 400, message: '请上传文件' });

    // 模拟OCR识别
    const ocrResult = simulateOCR(file.originalname, file.mimetype);

    // 清理临时文件
    try { fs.unlinkSync(file.path); } catch {}

    res.json({
      code: 200,
      message: 'OCR识别完成',
      data: {
        ...ocrResult,
        ocr_status: '已识别',
        raw_text: `识别结果 - 发票类型: ${ocrResult.invoice_type}\n发票号码: ${ocrResult.invoice_number}\n金额: ¥${ocrResult.amount}\n税额: ¥${ocrResult.tax_amount}\n供应商: ${ocrResult.supplier_name}\n日期: ${ocrResult.expense_on}\n置信度: ${(ocrResult.confidence * 100).toFixed(1)}%`,
      }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: 'OCR识别失败: ' + err.message });
  }
});

// ============ GET /api/project-expenses/summary (成本汇总) ============
router.get('/summary/stats', (req, res) => {
  const db = req.db;
  const { project_id, business_line } = req.query;
  let where = 'WHERE 1=1';
  const params = [];
  if (project_id) { where += ' AND project_id = ?'; params.push(project_id); }
  if (business_line) { where += ' AND business_line = ?'; params.push(business_line); }

  const byCategory = db.prepare(`SELECT expense_category, COUNT(*) as count, SUM(amount) as amount, SUM(tax_amount) as tax, SUM(total_cost) as total FROM project_expenses ${where} GROUP BY expense_category`).all(...params);
  const byApproval = db.prepare(`SELECT approval_status, COUNT(*) as count, SUM(amount) as amount FROM project_expenses ${where} GROUP BY approval_status`).all(...params);
  const byPayment = db.prepare(`SELECT payment_status, COUNT(*) as count, SUM(amount) as amount FROM project_expenses ${where} GROUP BY payment_status`).all(...params);
  const byMonth = db.prepare(`SELECT strftime('%Y-%m', expense_on) as month, COUNT(*) as count, SUM(amount) as amount FROM project_expenses ${where} AND expense_on IS NOT NULL GROUP BY month ORDER BY month`).all(...params);

  res.json({ code: 200, data: { byCategory, byApproval, byPayment, byMonth } });
});

// ============ 辅助函数 ============
function updateProjectTotalCost(db, projectId) {
  const totalCost = db.prepare('SELECT COALESCE(SUM(total_cost), 0) as total FROM project_expenses WHERE project_id = ?').get(projectId).total;
  db.prepare('UPDATE projects SET total_cost = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(totalCost, projectId);
}

function updateNodeActualCost(db, nodeId) {
  const laborTotal = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM project_expenses WHERE node_id = ? AND expense_category = '人工费'").get(nodeId).total;
  const materialTotal = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM project_expenses WHERE node_id = ? AND expense_category = '材料费'").get(nodeId).total;
  db.prepare('UPDATE project_nodes SET actual_labor_cost = ?, actual_material_cost = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(laborTotal, materialTotal, nodeId);
}

module.exports = router;