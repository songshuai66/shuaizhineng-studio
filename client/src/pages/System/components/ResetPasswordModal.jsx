import React from 'react';
import { Modal, Form, Input } from 'antd';

const ResetPasswordModal = ({ open, resetUser, onOk, onCancel, form }) => {
  return (
    <Modal
      title={`重置密码 - ${resetUser?.display_name || resetUser?.username || ''}`}
      open={open}
      onOk={onOk}
      onCancel={onCancel}
      destroyOnHidden
    >
      <Form form={form} layout="vertical">
        <Form.Item name="password" label={<span data-dev="用户管理 > 表单 > 新密码 | new_password">新密码</span>} rules={[{ required: true, message: '请输入新密码' }, { min: 6, message: '密码至少6位' }]}>
          <Input.Password placeholder="请输入新密码" />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ResetPasswordModal;
