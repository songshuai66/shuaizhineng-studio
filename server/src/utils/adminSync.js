/**
 * 管理端数据同步工具 — 业务端操作后双写 admin.db
 *
 * 所有方法都是 fire-and-forget：失败不阻塞业务操作，仅打印日志
 */

function getAdminDb(req) {
  try {
    const dbRouter = req.app?.locals?.dbRouter;
    if (!dbRouter) return null;
    return dbRouter.getAdminDb();
  } catch {
    return null;
  }
}

/**
 * 同步用户信息到 admin.db
 * tenantId 从 req.user.tenant_id 自动获取
 */
function syncTenantUser(req, userData) {
  try {
    const adminDb = getAdminDb(req);
    if (!adminDb) return;

    const tenantId = req.user?.tenant_id;
    if (!tenantId) return;

    const { phone, user_id, display_name, username, role, role_id, department, status } = userData;

    if (!phone) return;

    // UPSERT: phone 全局唯一
    const existing = adminDb.prepare('SELECT id FROM tenant_users WHERE phone = ?').get(phone);

    if (existing) {
      // 不覆盖 owner 角色
      const existingRole = adminDb.prepare('SELECT role FROM tenant_users WHERE phone = ?').get(phone)?.role;
      const finalRole = existingRole === 'owner' ? 'owner' : (role || 'user');
      adminDb.prepare(`
        UPDATE tenant_users SET
          tenant_id = ?, user_id = ?, display_name = ?, username = ?,
          role = ?, role_id = ?, department = ?, status = ?,
          updated_at = (bjnow())
        WHERE phone = ?
      `).run(
        tenantId, user_id || null, display_name || '', username || '',
        finalRole, role_id || null, department || '', status ?? 1,
        phone
      );
    } else {
      adminDb.prepare(`
        INSERT INTO tenant_users (tenant_id, user_id, phone, display_name, username, role, role_id, department, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        tenantId, user_id || null, phone, display_name || '', username || '',
        'staff', role_id || null, department || '', status ?? 1
      );
    }
  } catch (err) {
    console.error('[adminSync] syncTenantUser error:', err.message);
  }
}

/**
 * 同步角色信息到 admin.db
 */
function syncTenantRole(req, roleData) {
  try {
    const adminDb = getAdminDb(req);
    if (!adminDb) return;

    const tenantId = req.user?.tenant_id;
    if (!tenantId) return;

    const { role_id, name, permissions, data_scope, status } = roleData;
    if (!role_id || !name) return;

    const existing = adminDb.prepare(
      'SELECT id FROM tenant_roles WHERE tenant_id = ? AND role_id = ?'
    ).get(tenantId, role_id);

    if (existing) {
      adminDb.prepare(`
        UPDATE tenant_roles SET
          name = ?, permissions = ?, data_scope = ?, status = ?,
          updated_at = (bjnow())
        WHERE tenant_id = ? AND role_id = ?
      `).run(
        name, permissions || '[]', data_scope || 'self', status ?? 1,
        tenantId, role_id
      );
    } else {
      adminDb.prepare(`
        INSERT INTO tenant_roles (tenant_id, role_id, name, permissions, data_scope, status)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        tenantId, role_id, name, permissions || '[]', data_scope || 'self', status ?? 1
      );
    }
  } catch (err) {
    console.error('[adminSync] syncTenantRole error:', err.message);
  }
}

/**
 * 删除 admin.db 中的角色记录
 */
function deleteTenantRole(req, roleId) {
  try {
    const adminDb = getAdminDb(req);
    if (!adminDb) return;

    const tenantId = req.user?.tenant_id;
    if (!tenantId) return;

    adminDb.prepare('DELETE FROM tenant_roles WHERE tenant_id = ? AND role_id = ?')
      .run(tenantId, roleId);
  } catch (err) {
    console.error('[adminSync] deleteTenantRole error:', err.message);
  }
}

module.exports = { syncTenantUser, syncTenantRole, deleteTenantRole };
