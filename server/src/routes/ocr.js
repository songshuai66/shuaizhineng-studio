const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', '..', 'uploads', 'ocr');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ dest: uploadDir, limits: { fileSize: 10 * 1024 * 1024 } });

router.post('/receipt', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ code: 400, message: '请上传收据图片' });

    const imageBase64 = fs.readFileSync(req.file.path, { encoding: 'base64' });

    const dashscopeRes = await fetch('https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.DASHSCOPE_API_KEY || ''}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'qwen-vl-plus',
        messages: [{
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
            { type: 'text', text: '请识别这张发票/收据上的信息，返回JSON格式：{"amount": 金额数字, "date": "日期YYYY-MM-DD", "merchant": "商户名称", "category": "费用类别（人工费/材料费/设备采购/运输费/外包费/差旅费/其他）"}' },
          ],
        }],
        max_tokens: 300,
      }),
    });

    if (!dashscopeRes.ok) throw new Error(`OCR API error: ${dashscopeRes.status}`);
    const data = await dashscopeRes.json();
    const assistantMsg = data.choices?.[0]?.message?.content || '';

    const jsonMatch = assistantMsg.match(/\{[\s\S]*\}/);
    let parsed = {};
    if (jsonMatch) {
      try { parsed = JSON.parse(jsonMatch[0]); } catch { /* use raw text as fallback */ }
    }

    fs.unlinkSync(req.file.path);
    res.json({ code: 200, data: { raw: assistantMsg, ...parsed } });
  } catch (e) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ code: 500, message: e.message });
  }
});

module.exports = router;
