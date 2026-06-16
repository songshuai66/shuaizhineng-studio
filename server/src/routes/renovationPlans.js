const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '../../uploads/renovation-drawings');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}_${file.originalname}`)
});
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

// GET /api/renovation-plans — 列表
router.get('/', (req, res) => {
  const db = req.db;
  try {
    const { page = 1, pageSize = 20, keyword = '', status = '' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    let where = 'WHERE 1=1';
    const params = [];
    if (keyword) { where += ' AND (p.name LIKE ?)'; params.push(`%${keyword}%`); }
    if (status) { where += ' AND rpl.status = ?'; params.push(status); }

    const total = db.prepare(`SELECT COUNT(*) as count FROM renovation_plans rpl LEFT JOIN projects p ON rpl.project_id = p.id ${where}`).get(...params).count;
    const list = db.prepare(`SELECT rpl.*, p.name as project_name FROM renovation_plans rpl LEFT JOIN projects p ON rpl.project_id = p.id ${where} ORDER BY rpl.created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(pageSize), offset);

    const countDrawings = db.prepare('SELECT COUNT(*) as count FROM renovation_plan_drawings WHERE plan_id = ?');
    const result = list.map(r => ({ ...r, drawing_count: countDrawings.get(r.id).count }));

    res.json({ code: 200, data: { list: result, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// GET /api/renovation-plans/:id — 详情+图纸列表
router.get('/:id', (req, res) => {
  const db = req.db;
  try {
    const plan = db.prepare(`SELECT rpl.*, p.name as project_name FROM renovation_plans rpl LEFT JOIN projects p ON rpl.project_id = p.id WHERE rpl.id = ?`).get(req.params.id);
    if (!plan) return res.status(404).json({ code: 404, message: '方案不存在' });

    const drawings = db.prepare('SELECT * FROM renovation_plan_drawings WHERE plan_id = ? ORDER BY uploaded_at DESC').all(req.params.id);
    res.json({ code: 200, data: { ...plan, drawings } });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// POST /api/renovation-plans
router.post('/', (req, res) => {
  const db = req.db;
  try {
    const { project_id, quote_id, area, status } = req.body;
    const result = db.prepare('INSERT INTO renovation_plans (project_id, quote_id, area, status) VALUES (?, ?, ?, ?)')
      .run(project_id || null, quote_id || null, area || 0, status || '设计中');
    res.json({ code: 200, data: { id: result.lastInsertRowid }, message: '创建成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// PUT /api/renovation-plans/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  try {
    const existing = db.prepare('SELECT * FROM renovation_plans WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ code: 404, message: '方案不存在' });
    const { project_id, quote_id, area, status } = req.body;
    db.prepare('UPDATE renovation_plans SET project_id=?, quote_id=?, area=?, status=?, updated_at=datetime(\'now\',\'localtime\') WHERE id=?')
      .run(project_id ?? existing.project_id, quote_id ?? existing.quote_id, area ?? existing.area, status ?? existing.status, req.params.id);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// DELETE /api/renovation-plans/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  try {
    const drawings = db.prepare('SELECT * FROM renovation_plan_drawings WHERE plan_id = ?').all(req.params.id);
    drawings.forEach(d => { try { fs.unlinkSync(d.file_path); } catch {} });
    db.prepare('DELETE FROM renovation_plan_drawings WHERE plan_id = ?').run(req.params.id);
    db.prepare('DELETE FROM renovation_plans WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// POST /api/renovation-plans/:id/drawings — 上传图纸
router.post('/:id/drawings', upload.single('file'), (req, res) => {
  const db = req.db;
  try {
    const plan = db.prepare('SELECT * FROM renovation_plans WHERE id = ?').get(req.params.id);
    if (!plan) return res.status(404).json({ code: 404, message: '方案不存在' });
    if (!req.file) return res.status(400).json({ code: 400, message: '请上传文件' });

    const { drawing_type } = req.body;
    const result = db.prepare('INSERT INTO renovation_plan_drawings (plan_id, drawing_type, file_name, file_path, file_size) VALUES (?, ?, ?, ?, ?)')
      .run(req.params.id, drawing_type, req.file.originalname, req.file.path, req.file.size);

    res.json({ code: 200, data: { id: result.lastInsertRowid }, message: '上传成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// DELETE /api/renovation-plans/:planId/drawings/:drawingId
router.delete('/:planId/drawings/:drawingId', (req, res) => {
  const db = req.db;
  try {
    const dwg = db.prepare('SELECT * FROM renovation_plan_drawings WHERE id = ? AND plan_id = ?').get(req.params.drawingId, req.params.planId);
    if (!dwg) return res.status(404).json({ code: 404, message: '图纸不存在' });
    try { fs.unlinkSync(dwg.file_path); } catch {}
    db.prepare('DELETE FROM renovation_plan_drawings WHERE id = ?').run(req.params.drawingId);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// GET /api/renovation-plans/:planId/drawings/:drawingId/download
router.get('/:planId/drawings/:drawingId/download', (req, res) => {
  const db = req.db;
  try {
    const dwg = db.prepare('SELECT * FROM renovation_plan_drawings WHERE id = ? AND plan_id = ?').get(req.params.drawingId, req.params.planId);
    if (!dwg) return res.status(404).json({ code: 404, message: '图纸不存在' });
    res.download(dwg.file_path, dwg.file_name);
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

module.exports = router;
