import React, { useState, useEffect } from 'react';
import {
  Card, Table, Button, Modal, Form, Tag, Space,
  Tabs, message, Popconfirm, Typography, Switch, Empty, Badge, Descriptions,
} from 'antd';
import {
  PlusOutlined, EditOutlined, FileTextOutlined,
  CopyOutlined, DeleteOutlined, SafetyOutlined,
} from '@ant-design/icons';
import request from '../../utils/request';
import { PERMISSION_TREE, DATA_SCOPE_OPTIONS, migratePermissions, FIELD_VISIBILITY_KEYS } from './constants/permissionTree';
import useFieldVisibilitySync from './hooks/useFieldVisibilitySync';
import RoleFormModal from './components/RoleFormModal';
import RoleTemplateGrid from './components/RoleTemplateGrid';
import PermissionTree from './components/PermissionTree';

const { Text, Title } = Typography;

const RoleManagement = ({ embedded }) => {
  const [roles, setRoles] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [detailRole, setDetailRole] = useState(null);
  const [checkedKeys, setCheckedKeys] = useState([]);
  const [form] = Form.useForm();
  const [tabKey, setTabKey] = useState('list');
  const [fieldPermissions, setFieldPermissions] = useState({});
  const [fieldVisibility, setFieldVisibility] = useState({});
  const { syncFieldVisibility } = useFieldVisibilitySync();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [rRes, tRes] = await Promise.all([
        request.get('/roles'),
        request.get('/roles/templates'),
      ]);
      setRoles(rRes.data || []);
      setTemplates(tRes.data || []);
    } catch (e) {
      message.error('获取数据失败');
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const data = {
        ...values,
        permissions: checkedKeys,
        is_template: values.is_template ? 1 : 0,
        status: values.status ? 1 : 0,
      };

      if (editingRole) {
        await request.put(`/roles/${editingRole.id}`, data);
      } else {
        await request.post('/roles', data);
      }

      const roleName = values.name;
      const oldRoleName = editingRole?.name;
      await syncFieldVisibility(roleName, oldRoleName, fieldVisibility, fieldPermissions);

      message.success(editingRole ? '更新成功' : '创建成功');
      setModalOpen(false);
      setEditingRole(null);
      setCheckedKeys([]);
      fetchData();
    } catch (e) {
      if (e.errorFields) return;
      message.error(e.message || '保存失败');
    }
  };

  const handleToggleStatus = async (role) => {
    try {
      const newStatus = role.status !== 0 ? 0 : 1;
      await request.put(`/roles/${role.id}`, { status: newStatus });
      message.success(newStatus ? '已启用' : '已禁用');
      fetchData();
    } catch (e) {
      message.error(e.message || '操作失败');
    }
  };

  const handleFromTemplate = async (template) => {
    try {
      const existingNames = new Set(roles.map(r => r.name));
      let name = template.name;
      // 如果已有同名角色，加（副本）后缀
      if (existingNames.has(name)) {
        let i = 0;
        do {
          i++;
          name = template.name + (i === 1 ? '(副本)' : `(副本${i})`);
        } while (existingNames.has(name));
      }
      await request.post('/roles/from-template', {
        template_id: template.id,
        name: name,
      });
      message.success('从模板创建成功');
      fetchData();
    } catch (e) {
      message.error(e.message || '创建失败');
    }
  };

  const handleDelete = async (role) => {
    try {
      await request.delete(`/roles/${role.id}`);
      message.success('删除成功');
      fetchData();
    } catch (e) {
      message.error(e.message || '删除失败');
    }
  };

  const openEdit = async (role) => {
    setEditingRole(role);
    const perms = migratePermissions(role.permissions);
    setCheckedKeys(perms);
    setModalOpen(true);
    setTimeout(() => {
      form.setFieldsValue({
        name: role.name,
        description: role.description,
        is_template: !!role.is_template,
        status: role.status !== 0,
        sort_order: role.sort_order,
        data_scope: role.data_scope || 'all',
      });
    }, 0);
    try {
      const res = await request.get('/field-permissions');
      const fp = res.data || {};
      setFieldPermissions(fp);
      const vis = {};
      FIELD_VISIBILITY_KEYS.forEach(fk => {
        const allowed = fp[fk.key] || [];
        vis[fk.key] = allowed.length === 0 || allowed.includes(role.name);
      });
      setFieldVisibility(vis);
    } catch { setFieldPermissions({}); setFieldVisibility({}); }
  };

  const openCreate = async () => {
    setEditingRole(null);
    setCheckedKeys([]);
    setModalOpen(true);
    setTimeout(() => {
      form.resetFields();
      form.setFieldsValue({ is_template: false, status: true, sort_order: 0, data_scope: 'self' });
    }, 0);
    try {
      const res = await request.get('/field-permissions');
      const fp = res.data || {};
      setFieldPermissions(fp);
      const vis = {};
      FIELD_VISIBILITY_KEYS.forEach(fk => { vis[fk.key] = true; });
      setFieldVisibility(vis);
    } catch { setFieldPermissions({}); setFieldVisibility({}); }
  };

  const openDetail = (role) => {
    setDetailRole(role);
  };

  const columns = [
    {
      title: '角色名称',
      dataIndex: 'name',
      key: 'name',
      width: 160,
      render: (val, r) => (
        <Space>
          <SafetyOutlined style={{ color: '#007AFF' }} />
          <Text strong>{val}</Text>
          {r.is_template === 1 && <Tag color="blue">模板</Tag>}
        </Space>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '数据范围',
      dataIndex: 'data_scope',
      key: 'data_scope',
      width: 130,
      render: (val) => {
        const opt = DATA_SCOPE_OPTIONS.find(o => o.value === val) || DATA_SCOPE_OPTIONS[2];
        return <Tag color={opt.color}>{opt.label}</Tag>;
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (val, r) => (
        <Switch
          checked={val !== 0}
          size="small"
          onChange={() => handleToggleStatus(r)}
        />
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_, r) => (
        <Space size={0}>
          <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(r)} />
          <Button type="text" size="small" icon={<FileTextOutlined />} onClick={() => openDetail(r)} />
          <Button type="text" size="small" icon={<CopyOutlined />} onClick={() => handleFromTemplate(r)} />
          <Popconfirm
            title="确认删除此角色？"
            onConfirm={() => handleDelete(r)}
            okText="确认"
            cancelText="取消"
          >
            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const content = (
    <Tabs activeKey={tabKey} onChange={setTabKey} items={[
      {
        key: 'list',
        label: `角色列表 (${roles.length})`,
        children: roles.length === 0 ? (
          <Empty
            description="暂无角色"
            style={{ padding: 60 }}
          >
            <Space>
              <Button type="primary" onClick={() => setTabKey('templates')}>从模板创建</Button>
              <Button onClick={openCreate}>新建自定义角色</Button>
            </Space>
          </Empty>
        ) : (
          <Table
            dataSource={roles}
            columns={columns}
            rowKey="id"
            loading={loading}
            pagination={false}
            size="middle"
          />
        ),
      },
      {
        key: 'templates',
        label: `权限模板 (${templates.length})`,
        children: (
          <RoleTemplateGrid
            templateRoles={templates}
            onEdit={openEdit}
            onDetail={openDetail}
            onCopy={handleFromTemplate}
            onDelete={handleDelete}
          />
        ),
      },
    ]} />
  );

  return (
    <div>
      {embedded ? (
        <div>
          <div style={{ marginBottom: 12, textAlign: 'right' }}>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增角色</Button>
          </div>
          {content}
        </div>
      ) : (
        <Card
          title={<Space><SafetyOutlined />角色权限管理</Space>}
          extra={
            <Space>
              <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增角色</Button>
            </Space>
          }
        >
          {content}
        </Card>
      )}

      <RoleFormModal
        open={modalOpen}
        editingRole={editingRole}
        onOk={handleSave}
        onCancel={() => { setModalOpen(false); setEditingRole(null); }}
        form={form}
        checkedKeys={checkedKeys}
        onCheckChange={setCheckedKeys}
        fieldVisibility={fieldVisibility}
        onFieldVisibilityChange={(key, checked) => setFieldVisibility(prev => ({ ...prev, [key]: checked }))}
      />

      <Modal
        title={detailRole ? `角色详情 - ${detailRole.name}` : '角色详情'}
        open={!!detailRole}
        onCancel={() => setDetailRole(null)}
        footer={<Button onClick={() => setDetailRole(null)}>关闭</Button>}
        width={640}
      >
        {detailRole && (
          <div>
            <Space style={{ marginBottom: 16 }}>
              <Tag color={detailRole.is_system !== 0 ? 'gold' : (detailRole.is_template ? 'blue' : 'default')}>
                {detailRole.is_system !== 0 ? '系统模板' : (detailRole.is_template ? '自定义模板' : '普通角色')}
              </Tag>
            </Space>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="角色名称">{detailRole.name}</Descriptions.Item>
              <Descriptions.Item label="数据范围">
                {(() => {
                  const opt = DATA_SCOPE_OPTIONS.find(o => o.value === detailRole.data_scope) || DATA_SCOPE_OPTIONS[2];
                  return <Tag color={opt.color}>{opt.label}</Tag>;
                })()}
              </Descriptions.Item>
              <Descriptions.Item label="状态"><Badge status={detailRole.status !== 0 ? 'success' : 'default'} text={detailRole.status !== 0 ? '启用' : '禁用'} /></Descriptions.Item>
              <Descriptions.Item label="描述" span={2}>{detailRole.description || '-'}</Descriptions.Item>
            </Descriptions>
            <Title level={5} style={{ marginTop: 16 }}>已授权权限</Title>
            <PermissionTree
              checkedKeys={migratePermissions(detailRole.permissions)}
              onCheck={() => {}}
              disabled
            />
          </div>
        )}
      </Modal>
    </div>
  );
};

export default RoleManagement;
