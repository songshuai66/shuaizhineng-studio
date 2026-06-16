import React, { useState, useEffect } from 'react';
import {
  Card, Table, Button, Modal, Form, Tag, Space,
  message, Popconfirm, Typography, Avatar, Badge,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined,
  LockOutlined, ApartmentOutlined,
} from '@ant-design/icons';
import request from '../../utils/request';
import { formatPhone } from '../../utils/format';
import useUserTableTree from './hooks/useUserTableTree';
import UserFormModal from './components/UserFormModal';
import ResetPasswordModal from './components/ResetPasswordModal';

const { Text } = Typography;
const STATUS_MAP = { 1: { text: '启用', color: 'success' }, 0: { text: '禁用', color: 'default' } };

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [departmentTree, setDepartmentTree] = useState([]);
  const [flatDepts, setFlatDepts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [resetPwdOpen, setResetPwdOpen] = useState(false);
  const [resetUser, setResetUser] = useState(null);
  const [form] = Form.useForm();
  const [pwdForm] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [uRes, rRes, dRes, dFlatRes] = await Promise.all([
        request.get('/users'),
        request.get('/roles'),
        request.get('/departments/tree'),
        request.get('/departments'),
      ]);
      setUsers(uRes.data || []);
      setRoles(rRes.data || []);
      setDepartmentTree(dRes.data || []);
      setFlatDepts(dFlatRes.data || []);
    } catch (e) {
      message.error('获取数据失败');
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const tableData = useUserTableTree(flatDepts, users);

  const handleSave = async () => {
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
      setModalOpen(false);
      setEditingUser(null);
      fetchData();
    } catch (e) {
      if (e.errorFields) return;
      message.error(e.message || '保存失败');
    }
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`/users/${id}`);
      message.success('删除成功');
      fetchData();
    } catch (e) {
      message.error('删除失败');
    }
  };

  const handleResetPwd = async () => {
    try {
      const values = await pwdForm.validateFields();
      await request.put(`/users/${resetUser.id}/password`, { password: values.password });
      message.success('密码重置成功');
      setResetPwdOpen(false);
    } catch (e) {
      if (e.errorFields) return;
      message.error('重置失败');
    }
  };

  const openEdit = (user) => {
    setEditingUser(user);
    form.setFieldsValue({
      username: user.username,
      display_name: user.display_name,
      phone: user.phone,
      department_id: user.department_id || null,
      role: user.role,
      role_ids: user.role_ids || (user.role_id ? [user.role_id] : []),
      status: user.status !== 0,
    });
    setModalOpen(true);
  };

  const openCreate = () => {
    setEditingUser(null);
    setModalOpen(true);
    setTimeout(() => {
      form.resetFields();
      form.setFieldsValue({ status: true, role: 'staff' });
    }, 0);
  };

  const columns = [
    {
      title: <span data-dev="用户管理 > 列表 > 用户 | user">用户 / 部门</span>,
      key: 'name',
      width: 240,
      render: (_, r) => {
        if (r._rowType === 'dept') {
          const userCount = r.children ? r.children.filter(c => c._rowType === 'user').length : 0;
          return (
            <Space>
              <ApartmentOutlined style={{ color: '#007AFF' }} />
              <Text strong>{r.name}</Text>
              <Tag color="blue">{userCount}人</Tag>
            </Space>
          );
        }
        return (
          <Space style={{ paddingLeft: 24 }}>
            <Avatar size="small" icon={<UserOutlined />} style={{ background: '#007AFF' }}>{(r.display_name || r.username || '?')[0]}</Avatar>
            <div>
              <div><Text strong>{r.display_name || r.username}</Text></div>
              <div><Text type="secondary" style={{ fontSize: 12 }}>{r.username}</Text></div>
            </div>
          </Space>
        );
      },
    },
    {
      title: <span data-dev="用户管理 > 列表 > 手机号 | phone">手机号</span>,
      dataIndex: 'phone',
      key: 'phone',
      width: 140,
      render: (v, r) => r._rowType === 'dept' ? null : (formatPhone(v) || '-'),
    },
    {
      title: <span data-dev="用户管理 > 列表 > 角色 | role">角色</span>,
      key: 'role',
      width: 160,
      render: (_, r) => {
        if (r._rowType === 'dept') return null;
        const roleNames = r.role_names || (r.role ? [r.role] : []);
        if (!roleNames.length) return <Text type="secondary">未分配</Text>;
        return roleNames.map((name, i) => <Tag key={i} color="blue">{name}</Tag>);
      },
    },
    {
      title: <span data-dev="用户管理 > 列表 > 状态 | status">状态</span>,
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (v, r) => {
        if (r._rowType === 'dept') return v !== 0 ? <Badge status="success" text="启用" /> : <Badge status="default" text="禁用" />;
        return <Badge {...(STATUS_MAP[v] || STATUS_MAP[0])} />;
      },
    },
    {
      title: <span data-dev="用户管理 > 列表 > 操作 | action">操作</span>,
      key: 'action',
      width: 220,
      render: (_, r) => {
        if (r._rowType === 'dept') return null;
        return (
          <Space size="small">
            <Button type="link" size="small" icon={<EditOutlined />} data-dev="用户管理 > 列表 > 编辑按钮 | edit" onClick={() => openEdit(r)}>编辑</Button>
            <Button type="link" size="small" icon={<LockOutlined />} data-dev="用户管理 > 列表 > 重置密码按钮 | reset_pwd" onClick={() => { setResetUser(r); pwdForm.setFieldsValue({ password: '123456' }); setResetPwdOpen(true); }}>重置密码</Button>
            {r.id !== 1 && (
              <Popconfirm title="确认删除？" onConfirm={() => handleDelete(r.id)}>
                <Button type="link" size="small" danger icon={<DeleteOutlined />} data-dev="用户管理 > 列表 > 删除按钮 | delete">删除</Button>
              </Popconfirm>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <div>
      <Card
        title={<Space><UserOutlined /><span data-dev="用户管理 > 页面 | page_title">用户管理</span></Space>}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate} data-dev="用户管理 > 新增用户按钮 | add_user">新增用户</Button>
        }
      >
        <Table
          dataSource={tableData}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={false}
          size="middle"
          defaultExpandAllRows
          rowClassName={(r) => r._rowType === 'dept' ? 'dept-row' : ''}
        />
      </Card>

      <UserFormModal
        open={modalOpen}
        editingUser={editingUser}
        onOk={handleSave}
        onCancel={() => { setModalOpen(false); setEditingUser(null); }}
        form={form}
        roles={roles}
        departmentTree={departmentTree}
      />

      <ResetPasswordModal
        open={resetPwdOpen}
        resetUser={resetUser}
        onOk={handleResetPwd}
        onCancel={() => setResetPwdOpen(false)}
        form={pwdForm}
      />
    </div>
  );
};

export default UserManagement;
