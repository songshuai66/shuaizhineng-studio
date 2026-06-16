const express = require('express');
const router = express.Router();

// GET /api/ai-config
router.get('/', (req, res) => {
  const db = req.db;
  const config = db.prepare('SELECT * FROM ai_config ORDER BY id DESC LIMIT 1').get();
  if (!config) {
    return res.json({
      code: 200,
      data: { api_endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1', api_key: '', model: 'qwen-vl-max', is_active: 0, prompt_template: '' },
    });
  }
  // Mask API key
  const masked = config.api_key ? '***' + config.api_key.slice(-4) : '';
  res.json({
    code: 200,
    data: { ...config, api_key: masked },
  });
});

// PUT /api/ai-config — upsert
router.put('/', (req, res) => {
  const db = req.db;
  const { api_endpoint, api_key, model, is_active, prompt_template } = req.body;

  const existing = db.prepare('SELECT * FROM ai_config ORDER BY id DESC LIMIT 1').get();
  const finalApiKey = (api_key && api_key.startsWith('***')) ? (existing?.api_key || '') : (api_key || '');
  const finalEndpoint = api_endpoint || (existing?.api_endpoint || 'https://dashscope.aliyuncs.com/compatible-mode/v1');
  const finalModel = model || (existing?.model || 'qwen-vl-max');
  const finalActive = is_active !== undefined ? (is_active ? 1 : 0) : (existing?.is_active || 0);
  const finalPromptTemplate = prompt_template !== undefined ? prompt_template : (existing?.prompt_template || '');

  if (existing) {
    db.prepare('UPDATE ai_config SET api_endpoint=?, api_key=?, model=?, is_active=?, prompt_template=?, updated_at=CURRENT_TIMESTAMP WHERE id=?')
      .run(finalEndpoint, finalApiKey, finalModel, finalActive, finalPromptTemplate, existing.id);
  } else {
    db.prepare('INSERT INTO ai_config (api_endpoint, api_key, model, is_active, prompt_template) VALUES (?, ?, ?, ?, ?)')
      .run(finalEndpoint, finalApiKey, finalModel, finalActive, finalPromptTemplate);
  }
  res.json({ code: 200, message: '保存成功' });
});

// POST /api/ai-config/test — test API connection
router.post('/test', async (req, res) => {
  const db = req.db;
  let { api_endpoint, api_key, model } = req.body;
  if (!api_endpoint) return res.status(400).json({ code: 400, message: 'API 端点不能为空' });

  // If key is masked (***xxxx), read real key from DB
  if (api_key && api_key.startsWith('***')) {
    const existing = db.prepare('SELECT api_key FROM ai_config ORDER BY id DESC LIMIT 1').get();
    api_key = existing?.api_key || api_key;
  }

  const testModel = model || 'qwen-vl-max';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  const logs = [];

  try {
    // Try /models first
    let url = api_endpoint.replace(/\/+$/, '') + '/models';
    logs.push(`[1] 尝试 GET ${url} key=${api_key ? api_key.slice(0, 10) + '...' : '(empty)'}`);
    let response = await fetch(url, {
      headers: { Authorization: `Bearer ${api_key || ''}` },
      signal: controller.signal,
    });

    logs.push(`[1] 响应: ${response.status}`);
    if (response.ok) {
      clearTimeout(timer);
      if (process.env.NODE_ENV === 'development') console.log('[AI Test]', logs.join(' | '));
      return res.json({ code: 200, message: '连接成功 (models)', data: { status: response.status, logs } });
    }

    // /models failed — try a lightweight chat completion
    url = api_endpoint.replace(/\/+$/, '') + '/chat/completions';
    logs.push(`[2] 尝试 POST ${url} model=${testModel}`);
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${api_key || ''}`,
      },
      body: JSON.stringify({
        model: testModel,
        messages: [{ role: 'user', content: 'hi' }],
        max_tokens: 1,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    logs.push(`[2] 响应: ${response.status}`);
    console.log('[AI Test]', logs.join(' | '));

    if (response.ok) {
      return res.json({ code: 200, message: '连接成功 (chat)', data: { status: response.status, logs } });
    }

    const text = await response.text().catch(() => '');
    const detail = text.slice(0, 300);
    logs.push(`错误: ${detail}`);
    console.error('[AI Test] FAILED:', logs.join(' | '));
    res.json({ code: 400, message: `连接失败 (${response.status}): ${detail}`, data: { logs } });
  } catch (err) {
    clearTimeout(timer);
    logs.push(`异常: ${err.message}`);
    console.error('[AI Test] ERROR:', logs.join(' | '));
    res.json({ code: 400, message: `连接失败: ${err.message}`, data: { logs } });
  }
});

// POST /api/ai-config/models — fetch available model list
router.post('/models', async (req, res) => {
  const db = req.db;
  let { api_endpoint, api_key } = req.body;
  if (!api_endpoint) return res.status(400).json({ code: 400, message: 'API 端点不能为空' });

  // If key is masked, read real key from DB
  if (api_key && api_key.startsWith('***')) {
    const existing = db.prepare('SELECT api_key FROM ai_config ORDER BY id DESC LIMIT 1').get();
    api_key = existing?.api_key || api_key;
  }

  try {
    const url = api_endpoint.replace(/\/+$/, '') + '/models';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${api_key || ''}` },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      return res.json({ code: 400, message: `获取模型列表失败 (${response.status}): ${text.slice(0, 200)}` });
    }

    const data = await response.json();
    const models = (data.data || data.models || data || [])
      .map(m => typeof m === 'string' ? m : (m.id || m.name || m.model || ''))
      .filter(Boolean)
      .sort();
    res.json({ code: 200, data: { models } });
  } catch (err) {
    res.json({ code: 400, message: `获取模型列表失败: ${err.message}` });
  }
});

module.exports = router;
