const express = require('express');
const router = express.Router();

// POST /api/design-drafts — 保存/更新草稿
router.post('/', (req, res) => {
  try {
    const db = req.db;
    const { page_type, design_id, draft_data } = req.body;
    const userId = req.user.id;

    if (!page_type || draft_data === undefined) {
      return res.status(400).json({ code: 400, message: 'page_type 和 draft_data 必填' });
    }

    const existing = db.prepare(
      'SELECT id FROM design_drafts WHERE user_id = ? AND page_type = ? AND design_id IS ?'
    ).get(userId, page_type, design_id ?? null);

    if (existing) {
      db.prepare(
        'UPDATE design_drafts SET draft_data = ?, updated_at = bjnow() WHERE id = ?'
      ).run(JSON.stringify(draft_data), existing.id);
    } else {
      db.prepare(
        'INSERT INTO design_drafts (user_id, page_type, design_id, draft_data) VALUES (?, ?, ?, ?)'
      ).run(userId, page_type, design_id ?? null, JSON.stringify(draft_data));
    }

    res.json({ code: 200, message: '草稿已保存' });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// GET /api/design-drafts — 获取草稿
router.get('/', (req, res) => {
  try {
    const db = req.db;
    const { page_type, design_id } = req.query;
    const userId = req.user.id;

    if (!page_type) {
      return res.status(400).json({ code: 400, message: 'page_type 必填' });
    }

    const draft = db.prepare(
      'SELECT * FROM design_drafts WHERE user_id = ? AND page_type = ? AND design_id IS ?'
    ).get(userId, page_type, design_id ? Number(design_id) : null);

    if (!draft) {
      return res.json({ code: 200, data: null });
    }

    res.json({
      code: 200,
      data: {
        ...draft,
        draft_data: JSON.parse(draft.draft_data || '{}'),
      },
    });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// DELETE /api/design-drafts — 删除草稿
router.delete('/', (req, res) => {
  try {
    const db = req.db;
    const { page_type, design_id } = req.query;
    const userId = req.user.id;

    db.prepare(
      'DELETE FROM design_drafts WHERE user_id = ? AND page_type = ? AND design_id IS ?'
    ).run(userId, page_type, design_id ? Number(design_id) : null);

    res.json({ code: 200, message: '草稿已删除' });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

module.exports = router;
