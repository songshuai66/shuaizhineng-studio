import React from 'react';
import { Modal, Form, Input, Select, Switch, Row, Col, TreeSelect } from 'antd';

const UserFormModal = ({ open, editingUser, onOk, onCancel, form, roles, departmentTree }) => {
  const activeRoles = roles.filter(r => r.status !== 0);

  return (
    <Modal
      title={editingUser ? '编辑用户' : '新增用户'}
      open={open}
      onOk={onOk}
      onCancel={onCancel}
      width={560}
      destroyOnHidden
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="username" label={<span data-dev="用户管理 > 表单 > 用户名 | username">用户名</span>} rules={[{ required: true, message: '请输入用户名' }]}>
              <Input placeholder="登录用户名" disabled={!!editingUser} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="display_name" label={<span data-dev="用户管理 > 表单 > 真实姓名 | display_name">真实姓名</span>} rules={[{ required: true, message: '请输入姓名' }]}>
              <Input placeholder="姓名" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="phone" label={<span data-dev="用户管理 > 表单 > 手机号 | phone">手机号</span>}>
              <Input placeholder="手机号" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="department_id" label={<span data-dev="用户管理 > 表单 > 部门 | department_id">部门</span>}>
              <TreeSelect
                placeholder="选择部门"
                allowClear
                treeDefaultExpandAll
                treeData={departmentTree}
                fieldNames={{ label: 'name', value: 'id', children: 'children' }}
              />
            </Form.Item>
          </Col>
        </Row>
        {!editingUser && (
          <Form.Item name="password" label={<span data-dev="用户管理 > 表单 > 初始密码 | password">初始密码</span>} rules={[{ required: !editingUser, message: '请输入密码' }]}>
            <Input.Password placeholder="请输入初始密码" />
          </Form.Item>
        )}
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="role_ids" label={<span data-dev="用户管理 > 表单 > 分配角色 | role_ids">分配角色</span>}>
              <Select
                mode="multiple"
                placeholder="选择角色"
                options={activeRoles.map(r => ({ label: r.name, value: r.id }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="status" label={<span data-dev="用户管理 > 表单 > 启用状态 | status">启用状态</span>} valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};

export default UserFormModal;
