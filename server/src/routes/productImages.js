const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, '../../uploads/products');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    const safeName = file.originalname.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9一-鿿_-]/g, '_');
    cb(null, `product_${safeName}_${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp'];
    cb(null, allowed.includes(path.extname(file.originalname).toLowerCase()));
  },
});

// GET /api/product-images
router.get('/', (req, res) => {
  const db = req.db;
  const { product_id, page = 1, pageSize = 200 } = req.query;
  const offset = (page - 1) * pageSize;

  let where = 'WHERE pi.status = 1';
  const params = [];
  if (product_id) {
    where += ' AND pi.product_id = ?';
    params.push(product_id);
  }

  const total = db.prepare(`SELECT COUNT(*) as count FROM product_images pi ${where}`).get(...params).count;
  const list = db.prepare(`
    SELECT pi.*, p.name as product_name, p.model as product_model, p.category_id, pc.name as category_name
    FROM product_images pi
    LEFT JOIN products p ON pi.product_id = p.id
    LEFT JOIN product_categories pc ON p.category_id = pc.id
    ${where}
    ORDER BY pi.sort_order ASC, pi.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, parseInt(pageSize), offset);

  res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

// GET /api/product-images/:id
router.get('/:id', (req, res) => {
  const db = req.db;
  const item = db.prepare('SELECT * FROM product_images WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ code: 404, message: '图片不存在' });
  res.json({ code: 200, data: item });
});

// POST /api/product-images
router.post('/', (req, res) => {
  const db = req.db;
  const { product_id, image_url, image_type, sort_order } = req.body;
  if (!image_url) return res.status(400).json({ code: 400, message: '图片地址不能为空' });

  const result = db.prepare(`
    INSERT INTO product_images (product_id, image_url, image_type, sort_order)
    VALUES (?, ?, ?, ?)
  `).run(product_id || null, image_url, image_type || 'gallery', sort_order || 0);

  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// POST /api/product-images/upload
router.post('/upload', upload.array('files', 200), (req, res) => {
  const db = req.db;
  const files = req.files || [];
  if (files.length === 0) return res.status(400).json({ code: 400, message: '请选择文件' });

  const results = files.map(f => {
    const url = '/uploads/products/' + f.filename;
    const safeOriginal = Buffer.from(f.originalname, 'latin1').toString('utf8');
    const originalName = safeOriginal.replace(/\.[^.]+$/, '');
    return {
      filename: f.filename,
      originalName,
      url,
      size: f.size,
    };
  });

  res.json({ code: 200, message: `成功上传 ${files.length} 个文件`, data: { files: results } });
});

// POST /api/product-images/batch-set
router.post('/batch-set', (req, res) => {
  const db = req.db;
  const { mappings } = req.body;
  if (!mappings || !Array.isArray(mappings) || mappings.length === 0) {
    return res.status(400).json({ code: 400, message: '请提供有效的映射数据' });
  }

  const insertImage = db.prepare(`
    INSERT INTO product_images (product_id, image_url, image_type, sort_order)
    VALUES (?, ?, 'thumb', 0)
  `);
  const updateProduct = db.prepare(`
    UPDATE products SET image_path = ?, image_source = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `);

  let matched = 0;
  for (const m of mappings) {
    if (!m.product_id || !m.image_url) continue;
    const source = m.image_source || 'uploaded';
    insertImage.run(m.product_id, m.image_url);
    updateProduct.run(m.image_url, source, m.product_id);
    matched++;
  }

  res.json({ code: 200, message: `成功关联 ${matched} 个产品图片` });
});

// PUT /api/product-images/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const { product_id, image_url, image_type, sort_order, status } = req.body;
  db.prepare(`
    UPDATE product_images SET product_id=?, image_url=?, image_type=?, sort_order=?, status=?
    WHERE id=?
  `).run(product_id || null, image_url, image_type || 'gallery', sort_order || 0, status ?? 1, req.params.id);

  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/product-images/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('UPDATE product_images SET status = 0 WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
