const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { decrypt } = require('../utils/crypto');
const router = express.Router();
router.use(authMiddleware);

// 工作室版 AI 网关 — 单库直连，仅支持平台托管 Key
router.post('/:tool_key', async (req, res) => {
  const { tool_key } = req.params;
  const db = req.db;

  // 1. 检查工具是否存在且启用
  const tool = db.prepare('SELECT * FROM ai_tools WHERE tool_key = ? AND status = 1').get(tool_key);
  if (!tool) return res.status(404).json({ code: 404, message: 'AI 工具不可用' });

  // 2. 从工具配置获取 API Key
  const config = JSON.parse(tool.api_config || '{}');
  const apiKey = config.api_key;
  if (!apiKey) return res.status(503).json({ code: 503, message: 'AI 服务未配置' });

  // 3. 转发到 AI 供应商
  const startTime = Date.now();
  try {
    const axios = require('axios');
    const payload = { model: tool.model, ...req.body };
    const response = await axios.post(config.endpoint, payload, {
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      timeout: 120000,
    });

    res.json({ code: 200, data: response.data });
  } catch (err) {
    console.error('[aiGateway] call failed:', err.message);
    res.status(502).json({ code: 502, message: 'AI 服务调用失败' });
  }
});

module.exports = router;
