const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, '../../uploads/brands');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `brand_${Date.now()}_${Math.random().toString(36).slice(2, 6)}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
    cb(null, allowed.includes(path.extname(file.originalname).toLowerCase()));
  },
});

// GET /api/product-brands
router.get('/', (req, res) => {
  const db = req.db;
  try {
    const list = db.prepare('SELECT * FROM product_brands WHERE status = 1 ORDER BY sort_order ASC, created_at DESC').all();
    res.json({ code: 200, data: { list } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// POST /api/product-brands
router.post('/', (req, res) => {
  const db = req.db;
  try {
    const { name, logo, description, country, agent_level, industry_rank, sort_order } = req.body;
    if (!name) return res.status(400).json({ code: 400, message: '品牌名称不能为空' });
    const result = db.prepare('INSERT INTO product_brands (name, logo, description, country, agent_level, industry_rank, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)').run(name, logo, description, country, agent_level, industry_rank ?? 0, sort_order || 0);
    res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// PUT /api/product-brands/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  try {
    const { name, logo, description, country, agent_level, industry_rank, sort_order, status } = req.body;
    db.prepare('UPDATE product_brands SET name=?, logo=?, description=?, country=?, agent_level=?, industry_rank=?, sort_order=?, status=? WHERE id=?').run(name, logo, description, country, agent_level, industry_rank, sort_order, status, req.params.id);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// DELETE /api/product-brands/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  try {
    db.prepare('UPDATE product_brands SET status = 0 WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// POST /api/product-brands/upload-logo
router.post('/upload-logo', upload.single('file'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ code: 400, message: '请选择文件' });
    const url = `/uploads/brands/${req.file.filename}`;
    res.json({ code: 200, data: { url } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// POST /api/product-brands/reorder — 拖拽排序
router.post('/reorder', (req, res) => {
  try {
    const db = req.db;
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ code: 400, message: '请提供排序数据' });
    const stmt = db.prepare('UPDATE product_brands SET sort_order = ? WHERE id = ?');
    const reorder = db.transaction(() => ids.forEach((id, i) => stmt.run(i, id)));
    reorder();
    res.json({ code: 200, message: '排序更新成功' });
  } catch (err) {
    console.error('product-brands reorder error:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
