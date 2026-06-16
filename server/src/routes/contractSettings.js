const express = require('express');
const router = express.Router();

// GET /api/contract-settings
router.get('/', (req, res) => {
  const db = req.db;
  try {
    const rows = db.prepare('SELECT * FROM contract_settings').all();
    const settings = {};
    rows.forEach(r => {
      try { settings[r.key] = JSON.parse(r.value); }
      catch { settings[r.key] = r.value; }
    });
    res.json({ code: 200, data: settings });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// PUT /api/contract-settings
router.put('/', (req, res) => {
  const db = req.db;
  try {
    const updates = req.body;
    const upsert = db.prepare(`INSERT INTO contract_settings (key, value, updated_at) VALUES (?, ?, datetime('now','localtime'))
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`);
    const tx = db.transaction(data => {
      for (const [key, value] of Object.entries(data)) {
        const storeVal = typeof value === 'object' ? JSON.stringify(value) : String(value);
        upsert.run(key, storeVal);
      }
    });
    tx(updates);
    res.json({ code: 200, message: '设置已更新' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

module.exports = router;
