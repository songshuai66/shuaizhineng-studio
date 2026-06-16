const express = require('express');
const router = express.Router();
const { generateSerialNo } = require('../utils/serialNo');

// POST /api/finance/entry — 统一记账入口
router.post('/', (req, res) => {
  const db = req.db;
  try {
    const {
      type, amount, category, reference_type, reference_id, reference_no,
      account_id, project_id, customer_id, counterparty, summary,
      vouchers, transaction_on
    } = req.body;

    if (!type || !amount) {
      return res.status(400).json({ code: 400, message: '缺少必填字段(type/amount)' });
    }

    const transaction_no = generateSerialNo(db, 'finance_transactions', 'transaction_no', 'FT');
    const date = transaction_on || new Date().toISOString().slice(0, 10);

    // 更新账户余额（如果指定了账户）
    let balance_after = null;
    if (account_id) {
      const account = db.prepare('SELECT balance FROM finance_accounts WHERE id = ? AND status = 1').get(account_id);
      if (!account) {
        return res.status(404).json({ code: 404, message: '账户不存在或已禁用' });
      }
      balance_after = type === 'income' ? account.balance + amount : account.balance - amount;
      db.prepare('UPDATE finance_accounts SET balance = ? WHERE id = ?').run(balance_after, account_id);
    }

    const result = db.prepare(`
      INSERT INTO finance_transactions
        (transaction_no, account_id, project_id, type, category, amount, balance_after,
         reference_type, reference_no, counterparty, invoice_id, approval_status,
         vouchers, remark, operator_id, transaction_on)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'auto', ?, ?, ?, ?)
    `).run(
      transaction_no, account_id || null, project_id || null, type, category || '其他',
      amount, balance_after, reference_type || 'manual', reference_no || null,
      counterparty || null, null, vouchers ? JSON.stringify(vouchers) : null,
      summary || null, req.user?.id, date
    );

    // 企业版：合同签署自动创建应收
    if (reference_type === 'contract' && type === 'income' && customer_id) {
      try {
        db.prepare(`
          INSERT INTO finance_ar_ap (type, project_id, customer_id, reference_type, reference_id, reference_no, total_amount, due_date, status)
          VALUES ('ar', ?, ?, 'contract', ?, ?, ?, date(?, '+30 days'), 'pending')
        `).run(project_id || null, customer_id, reference_id || null, reference_no, amount, date);
      } catch (e) { /* ar_ap table may not exist on team tier */ }
    }

    // 企业版：采购入库自动创建应付
    if (reference_type === 'purchase' && type === 'expense') {
      try {
        db.prepare(`
          INSERT INTO finance_ar_ap (type, project_id, reference_type, reference_id, reference_no, total_amount, status)
          VALUES ('ap', ?, 'purchase', ?, ?, ?, 'pending')
        `).run(project_id || null, reference_id || null, reference_no, amount);
      } catch (e) { /* ar_ap table may not exist */ }
    }

    // 更新项目总成本（支出类型 + 关联了项目）
    if (type === 'expense' && project_id) {
      try {
        const totalCost = db.prepare(
          'SELECT COALESCE(SUM(amount), 0) as total FROM project_expenses WHERE project_id = ?'
        ).get(project_id);
        db.prepare('UPDATE projects SET total_cost = ? WHERE id = ?').run(totalCost.total, project_id);
      } catch (e) { /* ignore, project_expenses might not exist */ }
    }

    res.json({
      code: 200, message: '记账成功',
      data: { id: result.lastInsertRowid, transaction_no, balance_after }
    });
  } catch (err) {
    console.error('financeEntry error:', err);
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
