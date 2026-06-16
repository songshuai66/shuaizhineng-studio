const { generateSerialNo } = require('../utils/serialNo');

function createFinanceEntry(db, user, data) {
  const { type, amount, category, reference_type, reference_id, reference_no,
    account_id, project_id, customer_id, counterparty, summary, vouchers, transaction_on } = data;
  if (!type || !amount) throw new Error('缺少必填字段');
  const transaction_no = generateSerialNo(db, 'finance_transactions', 'transaction_no', 'FT');
  const date = transaction_on || new Date().toISOString().slice(0, 10);
  let balance_after = null;
  if (account_id) {
    const account = db.prepare('SELECT balance FROM finance_accounts WHERE id = ? AND status = 1').get(account_id);
    if (!account) throw new Error('账户不存在');
    balance_after = type === 'income' ? account.balance + amount : account.balance - amount;
    db.prepare('UPDATE finance_accounts SET balance = ? WHERE id = ?').run(balance_after, account_id);
  }
  const ins = 'INSERT INTO finance_transactions (transaction_no,account_id,project_id,type,category,amount,balance_after,reference_type,reference_no,counterparty,invoice_id,approval_status,vouchers,remark,operator_id,transaction_on) VALUES (?,?,?,?,?,?,?,?,?,?,?,'auto',?,?,?,?)';
  const result = db.prepare(ins).run(transaction_no, account_id||null, project_id||null, type, category||'其他', amount, balance_after, reference_type||'manual', reference_no||null, counterparty||null, null, vouchers?JSON.stringify(vouchers):null, summary||null, user?.id, date);
  if (reference_type === 'contract' && type === 'income' && customer_id) {
    try { db.prepare('INSERT INTO finance_ar_ap (type,project_id,customer_id,reference_type,reference_id,reference_no,total_amount,due_date,status) VALUES ('ar',?,?,'contract',?,?,?,date(?,?'+30 days'),'pending')').run(project_id||null,customer_id,reference_id||null,reference_no,amount,date); } catch(e) { console.error('[Finance] AR自动记账失败:', e.message); }
  }
  if (reference_type === 'purchase' && type === 'expense') {
    try { db.prepare('INSERT INTO finance_ar_ap (type,project_id,reference_type,reference_id,reference_no,total_amount,status) VALUES ('ap',?,'purchase',?,?,?,'pending')').run(project_id||null,reference_id||null,reference_no,amount); } catch(e) { console.error('[Finance] AP自动记账失败:', e.message); }
  }
  if (type === 'expense' && project_id) {
    try { var t=db.prepare('SELECT COALESCE(SUM(amount),0) as total FROM project_expenses WHERE project_id=?').get(project_id); db.prepare('UPDATE projects SET total_cost=? WHERE id=?').run(t.total,project_id); } catch(e) { console.error('[Finance] 更新项目总成本失败:', e.message); }
  }
  return { id: result.lastInsertRowid, transaction_no, balance_after };
}
module.exports = { createFinanceEntry };