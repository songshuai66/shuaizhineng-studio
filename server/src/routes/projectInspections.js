const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const multer = require('multer');

// ============ 照片上传配置 ============
const UPLOAD_DIR = path.join(__dirname, '../../uploads/inspections');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `inspection_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext) || file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('仅支持图片文件'));
  },
});

// 获取巡检列表（支持按项目、状态筛选）
router.get('/', (req, res) => {
  try {
 const db = req.db;
  const { project_id, status, page = 1, pageSize = 20 } = req.query;
    let where = 'WHERE 1=1';
    const params = [];
    if (project_id) { where += ' AND pi.project_id = ?'; params.push(project_id); }
    if (status) { where += ' AND pi.result = ?'; params.push(status); }
    const list = db.prepare(
      `SELECT pi.*, p.name as project_name, pn.name as node_name
       FROM project_inspections pi
       LEFT JOIN projects p ON pi.project_id = p.id
       LEFT JOIN project_nodes pn ON pi.node_id = pn.id
       ${where} ORDER BY pi.inspected_at DESC`
    ).all(...params);
    res.json({ code: 200, data: { list, total: list.length } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// 新增巡检记录
router.post('/', (req, res) => {
  try {
 const db = req.db;
  const { project_id, node_id, template_id, result, issues, photos, inspector_id } = req.body;
    const r = db.prepare(
      `INSERT INTO project_inspections (project_id, node_id, template_id, result, issues, photos, inspector_id, inspected_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
    ).run(project_id, node_id, template_id || null, result || '待巡检', issues || '', photos || '', inspector_id || req.user?.id);
    res.json({ code: 200, data: { id: r.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// 更新巡检结果
router.put('/:id', (req, res) => {
  try {
 const db = req.db;
  const { result, issues, photos } = req.body;
    db.prepare(
      `UPDATE project_inspections SET result=COALESCE(?,result), issues=COALESCE(?,issues), photos=COALESCE(?,photos), inspected_at=CURRENT_TIMESTAMP WHERE id=?`
    ).run(result || null, issues || null, photos || null, req.params.id);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// 上传巡检照片（最多9张）
router.post('/:id/photos', upload.array('photos', 9), (req, res) => {
  try {
 const db = req.db;
  const { id } = req.params;
    const files = req.files;
    if (!files || files.length === 0) {
      return res.status(400).json({ code: 400, message: '请选择照片' });
    }
    const insert = db.prepare(
      `INSERT INTO inspection_photos (inspection_id, file_name, file_path, file_size, mime_type) VALUES (?, ?, ?, ?, ?)`
    );
    for (const f of files) {
      insert.run(parseInt(id), f.originalname, f.filename, f.size, f.mimetype);
    }
    const count = db.prepare('SELECT COUNT(*) as c FROM inspection_photos WHERE inspection_id = ?').get(parseInt(id));
    db.prepare('UPDATE project_inspections SET photos = ? WHERE id = ?').run(`${count.c}张`, parseInt(id));
    res.json({ code: 200, message: '照片上传成功', data: { count: count.c } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// 获取巡检照片列表
router.get('/:id/photos', (req, res) => {
  try { const db = req.db;
    const photos = db.prepare(
      'SELECT * FROM inspection_photos WHERE inspection_id = ? ORDER BY sort_order, id'
    ).all(parseInt(req.params.id));
    res.json({ code: 200, data: photos });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// 删除单张照片
router.delete('/:inspectionId/photos/:photoId', (req, res) => {
  try { const db = req.db;
    const photo = db.prepare('SELECT * FROM inspection_photos WHERE id = ? AND inspection_id = ?').get(parseInt(req.params.photoId), parseInt(req.params.inspectionId));
    if (!photo) return res.status(404).json({ code: 404, message: '照片不存在' });
    const filePath = path.join(UPLOAD_DIR, photo.file_path);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    db.prepare('DELETE FROM inspection_photos WHERE id = ?').run(photo.id);
    const count = db.prepare('SELECT COUNT(*) as c FROM inspection_photos WHERE inspection_id = ?').get(parseInt(req.params.inspectionId));
    db.prepare('UPDATE project_inspections SET photos = ? WHERE id = ?').run(count.c > 0 ? `${count.c}张` : '', parseInt(req.params.inspectionId));
    res.json({ code: 200, message: '照片已删除' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;