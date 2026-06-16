import React, { useState, useEffect, useCallback } from 'react';
import {
  Card, Table, Button, Modal, Form, message, Tag, Space,
  Typography, Avatar, Badge, Select, Row, Col,
} from 'antd';
import {
  PlusOutlined, EditOutlined, LockOutlined,
  ApartmentOutlined, SafetyOutlined, ReloadOutlined, CaretRightOutlined,
} from '@ant-design/icons';
import request from '../../utils/request';
import UserFormModal from './components/UserFormModal';
import ResetPasswordModal from './components/ResetPasswordModal';
import DepartmentManagement from './DepartmentManagement';
import RoleManagement from './RoleManagement';

const { Text } = Typography;

const DEPS = [
  { key: 'super_admin', label: '管理员', children: ['管理员'] },
  { key: 'sales_design', label: '销售设计', children: ['智能顾问', '智能顾问经理'] },
  { key: 'design', label: '家装设计', children: ['家装设计师', '家装设计经理'] },
  { key: 'project', label: '项目管理', children: ['项目总经理', '项目经理'] },
  { key: 'func', label: '专业职能', children: ['采购专员', '财务专员', '售后专员'] },
];

function getDeptGroup(name) {
  for (const g of DEPS) {
    if (g.children.includes(name)) return g.label;
  }
  return '其他';
}

const scopeLabels = { all: '全部数据', department_and_sub: '本部门及下属', department: '本部门', self: '仅本人' };
const scopeColors = { all: 'purple', department_and_sub: 'orange', department: 'blue', self: 'green' };

const UnifiedPanel = () => {
  // --- Data ---
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [deptTree, setDeptTree] = useState([]);
  const [flatDepts, setFlatDepts] = useState([]);
  const [loading, setLoading] = useState(false);

  // --- Filters ---
  const [selDept, setSelDept] = useState(null);
  const [selRole, setSelRole] = useState(null);
  const [expandedDepts, setExpandedDepts] = useState(new Set());
  const [roleGroupExpanded, setRoleGroupExpanded] = useState({});

  // --- User Modal ---
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form] = Form.useForm();

  // --- Reset Pwd Modal ---
  const [resetOpen, setResetOpen] = useState(false);
  const [resetUser, setResetUser] = useState(null);
  const [pwdForm] = Form.useForm();

  // --- Mgmt Modals ---
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, rRes, tRes, dRes, dFlatRes] = await Promise.all([
        request.get('/users'),
        request.get('/roles'),
        request.get('/roles/templates'),
        request.get('/departments/tree'),
        request.get('/departments'),
      ]);
      setUsers(uRes.data || []);
      setRoles(rRes.data || []);
      setTemplates(tRes.data || []);
      setDeptTree(dRes.data || []);
      setFlatDepts(dFlatRes.data || []);
    } catch { message.error('加载数据失败'); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // --- Filtered users ---
  const filteredUsers = users.filter(u => {
    if (selDept) {
      const deptName = u.department || '未分配';
      if (deptName !== selDept) return false;
    }
    if (selRole) {
      const roleName = u.role || u.role_name || '';
      if (roleName !== selRole) return false;
    }
    return true;
  });

  // --- Handlers ---
  const openCreate = () => {
    setEditingUser(null);
    setUserModalOpen(true);
    setTimeout(() => {
      form.resetFields();
      form.setFieldsValue({ status: true, role_ids: [] });
    }, 0);
  };

  const openEdit = (user) => {
    setEditingUser(user);
    setUserModalOpen(true);
    setTimeout(() => {
      form.setFieldsValue({
        username: user.username,
        display_name: user.display_name,
        phone: user.phone,
        department_id: user.department_id || undefined,
        role_ids: user.role_ids || [],
        status: user.status !== 0,
      });
    }, 0);
  };

  const handleSaveUser = async () => {
    try {
      const values = await form.validateFields();
      const data = { ...values, status: values.status ? 1 : 0 };

      if (editingUser) {
        delete data.password;
        await request.put(`/users/${editingUser.id}`, data);
        if (values.role_ids) {
          await request.post('/roles/batch-assign', { user_id: editingUser.id, role_ids: values.role_ids });
        }
        message.success('更新成功');
      } else {
        if (!values.password) return form.setFields([{ name: 'password', errors: ['请输入密码'] }]);
        const res = await request.post('/users', data);
        if (values.role_ids && res.data?.id) {
          await request.post('/roles/batch-assign', { user_id: res.data.id, role_ids: values.role_ids });
        }
        message.success('创建成功');
      }
      setUserModalOpen(false);
      setEditingUser(null);
      fetchAll();
    } catch (e) {
      if (e.errorFields) return;
      message.error(e.message || '保存失败');
    }
  };

  const handleResetPwd = async () => {
    try {
      const values = await pwdForm.validateFields();
      await request.put(`/users/${resetUser.id}/reset-password`, { password: values.password });
      message.success('密码重置成功');
      setResetOpen(false);
      setResetUser(null);
    } catch (e) {
      if (e.errorFields) return;
      message.error(e.message || '操作失败');
    }
  };

  // --- Stats ---
  const stats = {
    total: users.length,
    active: users.filter(u => u.status === 1).length,
    deptCount: flatDepts.length,
    roleCount: templates.length,
  };

  // --- Department display name ---
  const deptMap = {};
  flatDepts.forEach(d => { deptMap[d.id] = d.name; });

  // --- Build dept tree for filter (recursive render inline below) ---


  // --- Columns ---
  const columns = [
    {
      title: '用户', dataIndex: 'display_name', key: 'name', width: 200,
      render: (val, r) => (
        <Space>
          <Avatar size={32} style={{ backgroundColor: r.status ? '#2563eb' : '#d1d5db', flexShrink: 0 }}>
            {(val || r.username || '?')[0]}
          </Avatar>
          <div>
            <div style={{ fontWeight: 550, fontSize: 14 }}>{val || r.username}</div>
            <Text type="secondary" style={{ fontSize: 12 }}>{r.phone || '—'}</Text>
          </div>
        </Space>
      ),
    },
    {
      title: '部门', dataIndex: 'department', key: 'dept', width: 120,
      render: (v) => v || <Text type="secondary">未分配</Text>,
    },
    {
      title: '角色', dataIndex: 'role', key: 'role', width: 200,
      render: (v, r) => {
        const roleNames = r.roles || (v ? [v] : []);
        return (
          <Space size={4} wrap>
            {roleNames.slice(0, 3).map((rn, i) => (
              <Tag key={i} color="blue" style={{ margin: 0 }}>{rn}</Tag>
            ))}
            {roleNames.length > 3 && <Text type="secondary" style={{ fontSize: 11 }}>+{roleNames.length - 3}</Text>}
          </Space>
        );
      },
    },
    {
      title: '状态', dataIndex: 'status', key: 'status', width: 80,
      render: (v) => <Badge status={v ? 'success' : 'default'} text={v ? '启用' : '禁用'} />,
    },
    {
      title: '操作', key: 'actions', width: 160,
      render: (_, r) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(r)}>编辑</Button>
          <Button type="link" size="small" icon={<LockOutlined />} onClick={() => { setResetUser(r); setResetOpen(true); }}>密码</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', gap: 16, minHeight: 520 }}>
        {/* ===== LEFT PANEL ===== */}
        <div style={{ width: 240, flexShrink: 0 }}>
          {/* Department Tree */}
          <Card
            size="small"
            title={<span style={{ fontSize: 13, fontWeight: 600 }}>部门</span>}
            extra={<Button type="link" size="small" onClick={() => setDeptModalOpen(true)}>管理</Button>}
            style={{ marginBottom: 12 }}
            styles={{ body: { padding: '4px 8px', maxHeight: 280, overflowY: 'auto' } }}
          >
            {/* 全部部门 */}
            <div
              onClick={() => setSelDept(null)}
              style={{
                display: 'flex', alignItems: 'center', padding: '7px 10px', borderRadius: 6,
                cursor: 'pointer', fontSize: 13, gap: 8,
                background: !selDept ? '#eff4ff' : 'transparent',
                color: !selDept ? '#2563eb' : '#1a1a1d',
                fontWeight: !selDept ? 550 : 400,
                transition: 'all .12s', marginBottom: 2,
              }}
            >
              <span style={{ flex: 1 }}>全部</span>
              <span style={{
                fontSize: 11, fontWeight: 600, minWidth: 22, height: 22,
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                borderRadius: 11,
                background: !selDept ? '#2563eb' : (users.length > 0 ? '#e8f0fe' : '#f3f4f6'),
                color: !selDept ? '#fff' : (users.length > 0 ? '#2563eb' : '#9ca3af'),
              }}>{users.length}</span>
            </div>
            {/* 递归渲染部门节点 */}
            {(function renderDeptNodes(nodes, depth) {
              return nodes.map(node => {
                const hasKids = node.children?.length > 0;
                const isExpanded = expandedDepts.has(node.id);
                const count = node.user_count ?? 0;
                const isSelected = selDept === node.name;
                return (
                  <div key={node.id}>
                    <div style={{
                      display: 'flex', alignItems: 'center', padding: `7px 10px 7px ${10 + depth * 18}px`, borderRadius: 6,
                      cursor: 'pointer', fontSize: 13, gap: 8,
                      background: isSelected ? '#eff4ff' : 'transparent',
                      color: isSelected ? '#2563eb' : '#1a1a1d',
                      fontWeight: isSelected ? 550 : 400,
                      transition: 'all .12s',
                    }}>
                      {/* 展开/折叠箭头 */}
                      {hasKids ? (
                        <CaretRightOutlined
                          rotate={isExpanded ? 90 : 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedDepts(prev => {
                              const next = new Set(prev);
                              if (next.has(node.id)) next.delete(node.id); else next.add(node.id);
                              return next;
                            });
                          }}
                          style={{ fontSize: 10, color: '#9ca3af', transition: 'transform 0.15s', flexShrink: 0 }}
                        />
                      ) : (
                        <span style={{ width: 10, flexShrink: 0 }} />
                      )}
                      {/* 部门名 */}
                      <span
                        style={{ flex: 1 }}
                        onClick={() => {
                          if (hasKids) {
                            setExpandedDepts(prev => {
                              const next = new Set(prev);
                              if (next.has(node.id)) next.delete(node.id); else next.add(node.id);
                              return next;
                            });
                          }
                        }}
                      >
                        {node.name}
                      </span>
                      {/* 用户数 */}
                      <span
                        onClick={(e) => { e.stopPropagation(); setSelDept(isSelected ? null : node.name); }}
                        title="筛选该部门"
                        style={{
                          fontSize: 11, fontWeight: 600, minWidth: 22, height: 22,
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          borderRadius: 11, cursor: 'pointer',
                          background: isSelected ? (count > 0 ? '#2563eb' : '#d1d5db') : (count > 0 ? '#e8f0fe' : '#f3f4f6'),
                          color: isSelected ? '#fff' : (count > 0 ? '#2563eb' : '#9ca3af'),
                        }}>
                        {count}
                      </span>
                    </div>
                    {hasKids && isExpanded && renderDeptNodes(node.children, depth + 1)}
                  </div>
                );
              });
            })(deptTree, 0)}
          </Card>

          {/* Role List */}
          <Card
            size="small"
            title={<span style={{ fontSize: 13, fontWeight: 600 }}>角色</span>}
            extra={<Button type="link" size="small" onClick={() => setRoleModalOpen(true)}>管理</Button>}
            styles={{ body: { padding: '4px 8px', maxHeight: 280, overflowY: 'auto' } }}
          >
            <div
              onClick={() => setSelRole(null)}
              style={{
                display: 'flex', alignItems: 'center', padding: '7px 10px', borderRadius: 6,
                cursor: 'pointer', fontSize: 13, gap: 8,
                background: !selRole ? '#eff4ff' : 'transparent',
                color: !selRole ? '#2563eb' : '#1a1a1d',
                fontWeight: !selRole ? 550 : 400,
                transition: 'all .12s', marginBottom: 2,
              }}
            >
              <span style={{ flex: 1 }}>全部角色</span>
              <span style={{ fontSize: 11, color: '#9ca3af', background: '#f3f4f6', padding: '2px 7px', borderRadius: 8 }}>
                {roles.length}
              </span>
            </div>
            {DEPS.map(group => {
              const groupRoles = roles.filter(r => group.children.includes(r.name));
              if (groupRoles.length === 0) return null;
              return (
                <div key={group.key}>
                  <div style={{ fontSize: 11, color: '#9ca3af', padding: '6px 10px 2px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {group.label}
                  </div>
                  {groupRoles.map(r => (
                    <div key={r.id}
                      onClick={() => setSelRole(selRole === r.name ? null : r.name)}
                      style={{
                        display: 'flex', alignItems: 'center', padding: '7px 10px', borderRadius: 6,
                        cursor: 'pointer', fontSize: 13, gap: 8,
                        background: selRole === r.name ? '#eff4ff' : 'transparent',
                        color: selRole === r.name ? '#2563eb' : '#1a1a1d',
                        fontWeight: selRole === r.name ? 550 : 400,
                        transition: 'all .12s',
                      }}
                    >
                      <span style={{
                        width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                        background: scopeColors[r.data_scope] === 'purple' ? '#7c3aed'
                          : scopeColors[r.data_scope] === 'orange' ? '#ea580c'
                          : scopeColors[r.data_scope] === 'blue' ? '#2563eb'
                          : '#16a34a',
                      }} />
                      <span style={{ flex: 1 }}>{r.name}</span>
                    </div>
                  ))}
                </div>
              );
            })}
          </Card>
        </div>

        {/* ===== RIGHT PANEL ===== */}
        <div style={{ flex: 1 }}>
          {/* Stats */}
          <Row gutter={12} style={{ marginBottom: 16 }}>
            {[
              { label: '总用户', value: stats.total, color: '#2563eb' },
              { label: '启用', value: stats.active, color: '#16a34a' },
              { label: '部门', value: stats.deptCount, color: '#ea580c' },
              { label: '角色模板', value: stats.roleCount, color: '#7c3aed' },
            ].map(s => (
              <Col span={6} key={s.label}>
                <Card size="small" styles={{ body: { padding: '14px 16px', textAlign: 'center' } }}>
                  <div style={{ fontSize: 26, fontWeight: 750, color: s.color, letterSpacing: '-0.02em' }}>{s.value}</div>
                  <Text type="secondary" style={{ fontSize: 12 }}>{s.label}</Text>
                </Card>
              </Col>
            ))}
          </Row>

          {/* Toolbar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text type="secondary" style={{ fontSize: 13 }}>
              {selDept || '全部部门'} · {selRole || '全部角色'} · {filteredUsers.length} 人
            </Text>
            <Space>
              <Button icon={<ReloadOutlined />} onClick={fetchAll}>刷新</Button>
              <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增用户</Button>
            </Space>
          </div>

          {/* User Table */}
          <Table
            dataSource={filteredUsers}
            columns={columns}
            rowKey="id"
            loading={loading}
            pagination={false}
            size="middle"
            locale={{ emptyText: selDept || selRole ? '没有匹配的用户' : '暂无用户' }}
            style={{ background: '#fff', borderRadius: 10 }}
          />
        </div>
      </div>

      {/* ===== MODALS ===== */}
      <UserFormModal
        open={userModalOpen}
        editingUser={editingUser}
        onOk={handleSaveUser}
        onCancel={() => { setUserModalOpen(false); setEditingUser(null); }}
        form={form}
        roles={roles}
        departmentTree={deptTree}
      />

      <ResetPasswordModal
        open={resetOpen}
        user={resetUser}
        onOk={handleResetPwd}
        onCancel={() => { setResetOpen(false); setResetUser(null); }}
        form={pwdForm}
      />

      {/* Department Management Modal */}
      <Modal
        title="部门管理"
        open={deptModalOpen}
        onCancel={() => setDeptModalOpen(false)}
        footer={null}
        width={800}
        destroyOnHidden
      >
        <DepartmentManagement embedded />
      </Modal>

      {/* Role Management Modal */}
      <Modal
        title="角色与权限管理"
        open={roleModalOpen}
        onCancel={() => { setRoleModalOpen(false); fetchAll(); }}
        footer={null}
        width={900}
        destroyOnHidden
      >
        <RoleManagement embedded />
      </Modal>
    </div>
  );
};

export default UnifiedPanel;
