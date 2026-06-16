const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', '..', 'uploads', 'node-files');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + '_' + file.originalname),
});
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

router.get('/', (req, res) => {
  try {
    const db = req.db;
    const { project_id, node_id } = req.query;
    let where = 'WHERE 1=1';
    const params = [];
    if (project_id) { where += ' AND project_id = ?'; params.push(parseInt(project_id)); }
    if (node_id) { where += ' AND node_id = ?'; params.push(parseInt(node_id)); }
    const list = db.prepare(`SELECT * FROM project_node_files ${where} ORDER BY created_at DESC`).all(...params);
    res.json({ code: 200, data: { list, total: list.length } });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

router.post('/', upload.single('file'), (req, res) => {
  try {
    const db = req.db;
    const { project_id, node_id, file_type, remark } = req.body;
    if (!project_id || !node_id) return res.status(400).json({ code: 400, message: '项目和节点不能为空' });

    let filePath = '', fileName = '', fileSize = 0;
    if (req.file) {
      filePath = '/uploads/node-files/' + req.file.filename;
      fileName = req.file.originalname;
      fileSize = req.file.size;
    } else if (file_type === '360_link' && req.body.file_path) {
      filePath = req.body.file_path;
      fileName = req.body.file_name || '360链接';
    } else {
      return res.status(400).json({ code: 400, message: '请上传文件或填写360链接' });
    }

    const currentUser = req.user || {};
    const result = db.prepare('INSERT INTO project_node_files (project_id, node_id, file_name, file_path, file_type, file_size, remark, uploaded_by) VALUES (?,?,?,?,?,?,?,?)').run(
      parseInt(project_id), parseInt(node_id), fileName, filePath, file_type || 'image', fileSize, remark || null, currentUser.id || null
    );
    res.json({ code: 200, message: '上传成功', data: { id: result.lastInsertRowid, file_path: filePath } });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const db = req.db;
    const file = db.prepare('SELECT file_path FROM project_node_files WHERE id = ?').get(req.params.id);
    if (file && file.file_path && !file.file_path.startsWith('http') && file.file_path.startsWith('/uploads/')) {
      const fullPath = path.join(__dirname, '..', '..', file.file_path);
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    }
    db.prepare('DELETE FROM project_node_files WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

module.exports = router;
