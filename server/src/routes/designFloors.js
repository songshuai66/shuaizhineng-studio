const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, '../../uploads/floorplans');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `floor_${Date.now()}_${Math.random().toString(36).slice(2, 6)}${ext}`);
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

// GET /api/design-floors?design_id=1
router.get('/', (req, res) => {
  const db = req.db;
  const { design_id } = req.query;
  if (!design_id) return res.status(400).json({ code: 400, message: 'design_id is required' });
  const list = db.prepare('SELECT * FROM design_floors WHERE design_id = ? ORDER BY floor_order ASC').all(design_id);
  res.json({ code: 200, data: list });
});

// POST /api/design-floors
router.post('/', (req, res) => {
  const db = req.db;
  const { design_id, name, floor_order, rooms, floor_plan_url } = req.body;
  if (!design_id || !name) return res.status(400).json({ code: 400, message: 'design_id and name are required' });
  const result = db.prepare(
    'INSERT INTO design_floors (design_id, name, floor_order, rooms, floor_plan_url) VALUES (?, ?, ?, ?, ?)'
  ).run(design_id, name, floor_order || 0, JSON.stringify(rooms || []), floor_plan_url || '');
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/design-floors/batch - 批量更新 (必须在 /:id 之前)
router.put('/batch', (req, res) => {
  const db = req.db;
  const { floors } = req.body;
  if (!floors || !Array.isArray(floors)) return res.status(400).json({ code: 400, message: 'floors array is required' });
  const updateStmt = db.prepare(
    'UPDATE design_floors SET name = ?, floor_order = ?, rooms = ?, floor_plan_url = ? WHERE id = ? AND design_id = ?'
  );
  const transaction = db.transaction((items) => {
    for (const f of items) {
      updateStmt.run(f.name, f.floor_order, JSON.stringify(f.rooms || []), f.floor_plan_url || '', f.id, f.design_id);
    }
  });
  transaction(floors);
  res.json({ code: 200, message: '批量更新成功' });
});

// PUT /api/design-floors/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const { name, floor_order, rooms, floor_plan_url } = req.body;
  const existing = db.prepare('SELECT * FROM design_floors WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ code: 404, message: '楼层不存在' });
  db.prepare(
    'UPDATE design_floors SET name = ?, floor_order = ?, rooms = ?, floor_plan_url = ? WHERE id = ?'
  ).run(
    name ?? existing.name,
    floor_order ?? existing.floor_order,
    rooms !== undefined ? JSON.stringify(rooms) : existing.rooms,
    floor_plan_url ?? existing.floor_plan_url,
    req.params.id
  );
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/design-floors/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('DELETE FROM design_floors WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

// POST /api/design-floors/upload-plan
router.post('/upload-plan', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ code: 400, message: '请选择文件' });
  const url = '/uploads/floorplans/' + req.file.filename;
  res.json({ code: 200, message: '上传成功', data: { url, filename: req.file.filename } });
});

module.exports = router;
