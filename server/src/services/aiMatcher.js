const AI_TIMEOUT = 30000;

async function callAI(apiEndpoint, apiKey, model, systemPrompt, userContent) {
  const url = apiEndpoint.replace(/\/+$/, '') + '/chat/completions';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`AI API 返回错误 ${res.status}: ${text.slice(0, 200)}`);
    }

    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function extractJSON(text) {
  try { return JSON.parse(text); } catch {}
  const block = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (block) {
    try { return JSON.parse(block[1].trim()); } catch {}
  }
  const obj = text.match(/\{[\s\S]*\}/);
  if (obj) {
    try { return JSON.parse(obj[0]); } catch {}
  }
  return null;
}

function buildCandidateList(candidates) {
  return candidates
    .map(c => {
      const parts = [`ID:${c.id}`, `名称:${c.name}`];
      if (c.model) parts.push(`型号:${c.model}`);
      if (c.brand_name) parts.push(`品牌:${c.brand_name}`);
      if (c.category_name) parts.push(`分类:${c.category_name}`);
      return '- ' + parts.join(' | ');
    })
    .join('\n');
}

function buildSampleExamples(samples) {
  if (!samples || samples.length === 0) return '';
  const lines = ['历史匹配示例（供参考，可据此推断匹配偏好）：'];
  for (const s of samples) {
    lines.push(`- ${s.image_url} → 产品: "${s.product_name}"`);
  }
  return lines.join('\n');
}

const DEFAULT_PROMPT = `你是智能家居产品图片匹配助手。分析每张产品图片的内容（外观、标签、包装、型号标识、品牌logo、产品特征等），从候选产品列表中找出最匹配的产品。

候选产品列表：
{{candidateList}}
{{sampleExamples}}

请以JSON格式返回每个图片的匹配结果：
{
  "results": [
    {
      "filename": "原文件名",
      "product_id": 匹配的产品ID或null,
      "confidence": "high|medium|low",
      "reasoning": "简短的中文判断理由（10字以内）"
    }
  ]
}

注意：
- product_id 必须是候选列表中的 ID，不确定则设为 null
- **最高优先级：图片文件名的前几个字**。文件名开头几个字通常就是产品名称的核心关键词，必须在候选列表中优先查找名称包含这些字的产品。例如文件名"智能开关Pro.jpg"的前几个字"智能开关"应直接匹配名称含"智能开关"的产品
- 智能开关类产品："一键"="一开"、"二键"="二开"、"三键"="三开"，两者完全等价，互相匹配
- 其次按颜色匹配：图片中出现白/灰/黑/金/银等颜色特征时，优先匹配规格参数中含有对应颜色的产品
- 图片中有清晰型号标签时优先用型号匹配，其次是品牌logo和产品外观特征
- 匹配度很高给 high，模糊判断给 medium，无法判断给 low`;

/**
 * @param {Object} config - { api_endpoint, api_key, model, prompt_template? }
 * @param {Array} items - [{ filename, imageUrl, existingMatch? }]
 * @param {Array} candidates - [{ id, name, model, brand_name?, category_name? }]
 * @param {string} baseUrl - absolute base URL for images
 * @param {Array} samples - [{ image_url, product_name }] recent successful matches
 */
async function matchImagesWithAI(config, items, candidates, baseUrl, samples) {
  if (!items || items.length === 0) return [];
  if (!candidates || candidates.length === 0) return items.map(i => ({
    filename: i.filename, match: null, score: 0, confidence: 'low', reasoning: '没有可匹配的产品',
  }));

  const candidateList = buildCandidateList(candidates);
  const sampleExamples = buildSampleExamples(samples || []);

  // Use custom prompt or default
  let systemPrompt = (config.prompt_template || DEFAULT_PROMPT)
    .replace(/\{\{candidateList\}\}/g, candidateList)
    .replace(/\{\{sampleExamples\}\}/g, sampleExamples);

  const userContent = [
    { type: 'text', text: '请匹配以下产品图片到候选列表中最合适的产品。' },
  ];

  for (const item of items) {
    const absoluteUrl = baseUrl.replace(/\/+$/, '') + '/' + item.imageUrl.replace(/^\/+/, '');
    userContent.push({
      type: 'image_url',
      image_url: { url: absoluteUrl, detail: 'low' },
    });
    userContent.push({
      type: 'text',
      text: `文件: ${item.filename}${item.existingMatch ? ` (当前匹配: ${item.existingMatch.name}, 得分:${item.existingMatch.score})` : ''}`,
    });
  }

  try {
    const response = await callAI(
      config.api_endpoint,
      config.api_key,
      config.model,
      systemPrompt,
      userContent,
    );

    const content = response?.choices?.[0]?.message?.content;
    if (!content) throw new Error('AI 未返回有效内容');

    const parsed = extractJSON(content);
    if (!parsed || !Array.isArray(parsed.results)) {
      throw new Error('AI 返回格式无法解析');
    }

    const candidateMap = new Map(candidates.map(c => [c.id, c]));

    return items.map(item => {
      const aiResult = (parsed.results || []).find(r => r.filename === item.filename);
      if (!aiResult || !aiResult.product_id || aiResult.confidence === 'low') {
        return {
          filename: item.filename,
          match: null,
          score: 0,
          confidence: 'low',
          reasoning: aiResult?.reasoning || 'AI 未能匹配',
        };
      }

      const product = candidateMap.get(aiResult.product_id);
      if (!product) {
        return {
          filename: item.filename,
          match: null,
          score: 0,
          confidence: 'low',
          reasoning: 'AI 返回的产品ID不在候选列表中',
        };
      }

      const scoreMap = { high: 75, medium: 45, low: 15 };
      const score = scoreMap[aiResult.confidence] || 50;

      return {
        filename: item.filename,
        match: { id: product.id, name: product.name, model: product.model },
        score,
        confidence: aiResult.confidence,
        reasoning: aiResult.reasoning || '',
      };
    });
  } catch (err) {
    console.error('AI matching error:', err.message);
    return items.map(i => ({
      filename: i.filename,
      match: null,
      score: 0,
      confidence: 'low',
      reasoning: `AI 匹配失败: ${err.message}`,
    }));
  }
}

module.exports = { matchImagesWithAI };
