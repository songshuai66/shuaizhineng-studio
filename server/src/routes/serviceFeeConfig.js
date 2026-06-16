const express = require('express');
const router = express.Router();

// GET /api/service-fee-config
router.get('/', (req, res) => {
  const db = req.db;
  const configs = db.prepare('SELECT * FROM service_fee_config WHERE is_active = 1').all();
  const map = {};
  configs.forEach(c => { map[c.config_key] = c.config_value; });
  res.json({ code: 200, data: map });
});

// PUT /api/service-fee-config
router.put('/', (req, res) => {
  const db = req.db;
  const { configs } = req.body;
  if (!configs || typeof configs !== 'object') {
    return res.status(400).json({ code: 400, message: 'configs 必须为对象' });
  }
  const upsert = db.prepare(`INSERT INTO service_fee_config (tenant_id, config_key, config_value)
    VALUES ('default', ?, ?) ON CONFLICT(tenant_id, config_key) DO UPDATE SET config_value = ?, updated_at = CURRENT_TIMESTAMP`);
  const updateAll = db.transaction(() => {
    Object.entries(configs).forEach(([key, value]) => {
      upsert.run(key, String(value), String(value));
    });
  });
  updateAll();
  res.json({ code: 200, message: '费用配置更新成功' });
});

module.exports = router;
