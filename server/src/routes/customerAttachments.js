const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const UPLOAD_BASE = path.join(__dirname, '..', '..', 'uploads', 'customers');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(UPLOAD_BASE, String(req.params.id));
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ts = Date.now();
    const rand = Math.random().toString(36).slice(2, 6);
    const safeName = Buffer.from(file.originalname, 'latin1').toString('utf8').replace(/[^a-zA-Z0-9.一-鿿]/g, '_');
    cb(null, `${ts}_${rand}_${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
});

// GET /api/customers/attachments/counts?ids=1,2,3 — 批量查询附件数量
router.get('/attachments/counts', (req, res) => {
  try {
    const db = req.db;
    const ids = (req.query.ids || '').split(',').map(Number).filter(Boolean);
    if (ids.length === 0) return res.json({ code: 200, data: {} });
    const placeholders = ids.map(() => '?').join(',');
    const rows = db.prepare(
      `SELECT customer_id, COUNT(*) as count FROM customer_attachments WHERE customer_id IN (${placeholders}) AND status = 1 GROUP BY customer_id`
    ).all(...ids);
    const result = {};
    ids.forEach(id => { result[id] = 0; });
    rows.forEach(r => { result[r.customer_id] = r.count; });
    res.json({ code: 200, data: result });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// POST /api/customers/:id/attachments
router.post('/:id/attachments', upload.single('file'), (req, res) => {
  try {
    const db = req.db;
    const customerId = parseInt(req.params.id);
    if (!customerId) return res.status(400).json({ code: 400, message: '无效的客户ID' });
    if (!req.file) return res.status(400).json({ code: 400, message: '请选择文件' });

    const relativePath = `/uploads/customers/${customerId}/${req.file.filename}`;
    const file_name = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
    const remark = req.body.remark || '';

    const info = db.prepare(`
      INSERT INTO customer_attachments (customer_id, file_name, file_path, remark, file_size, mime_type)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(customerId, file_name, relativePath, remark, req.file.size, req.file.mimetype || 'application/octet-stream');

    res.json({
      code: 200, message: '上传成功',
      data: { id: info.lastInsertRowid, file_name, file_path: relativePath, file_size: req.file.size, mime_type: req.file.mimetype },
    });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// GET /api/customers/:id/attachments
router.get('/:id/attachments', (req, res) => {
  try {
    const db = req.db;
    const list = db.prepare(
      'SELECT id, customer_id, file_name, file_path, remark, file_size, mime_type, created_at FROM customer_attachments WHERE customer_id = ? AND status = 1 ORDER BY created_at DESC'
    ).all(parseInt(req.params.id));
    res.json({ code: 200, data: { list } });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// PUT /api/customers/:id/attachments/:aid
router.put('/:id/attachments/:aid', (req, res) => {
  try {
    const db = req.db;
    const { remark } = req.body;
    db.prepare('UPDATE customer_attachments SET remark = ? WHERE id = ? AND customer_id = ?')
      .run(remark || '', parseInt(req.params.aid), parseInt(req.params.id));
    res.json({ code: 200, message: '更新成功' });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// DELETE /api/customers/:id/attachments/:aid
router.delete('/:id/attachments/:aid', (req, res) => {
  try {
    const db = req.db;
    db.prepare('UPDATE customer_attachments SET status = 0 WHERE id = ? AND customer_id = ?')
      .run(parseInt(req.params.aid), parseInt(req.params.id));
    res.json({ code: 200, message: '删除成功' });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

module.exports = router;
