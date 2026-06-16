const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'products');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const fs = require('fs');
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const ts = Date.now();
    const rand = Math.random().toString(36).slice(2, 6);
    cb(null, `img_${ts}_${rand}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.svg'].includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('仅支持 jpg/png/webp/gif/bmp/svg 格式'));
    }
  },
});

// POST /api/upload/product-images — batch upload product images
router.post('/product-images', (req, res) => {
  upload.array('images', 50)(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ code: 400, message: '单张图片不能超过 10MB' });
      if (err.code === 'LIMIT_FILE_COUNT') return res.status(400).json({ code: 400, message: '一次最多上传 50 张' });
      return res.status(400).json({ code: 400, message: err.message });
    }
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ code: 400, message: '请选择图片' });
    }
    const files = req.files.map(f => ({
      filename: f.filename,
      originalName: Buffer.from(f.originalname, 'latin1').toString('utf8'),
      url: `/uploads/products/${f.filename}`,
      size: f.size,
    }));
    res.json({ code: 200, data: files });
  });
});

module.exports = router;
