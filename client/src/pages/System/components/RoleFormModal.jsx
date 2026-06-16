import React, { useEffect } from 'react';
import { Modal, Form, Input, Select, Switch, Divider, Typography, Row, Col, Checkbox } from 'antd';
import { DATA_SCOPE_OPTIONS, FIELD_VISIBILITY_KEYS, getAllKeys, PERMISSION_TREE } from '../constants/permissionTree';
import PermissionTree from './PermissionTree';

const { Text } = Typography;

const RoleFormModal = ({
  open, editingRole, onOk, onCancel,
  form, checkedKeys, onCheckChange,
  fieldVisibility, onFieldVisibilityChange,
}) => {
  // 管理员全权限联动：检测通配符 *
  const isAdmin = editingRole?.permissions && (
    (typeof editingRole.permissions === 'string' && editingRole.permissions.includes('"*"')) ||
    (editingRole.permissions?.pages && editingRole.permissions.pages.includes('*'))
  );

  useEffect(() => {
    if (open && isAdmin && (!checkedKeys || checkedKeys.length === 0)) {
      onCheckChange(getAllKeys(PERMISSION_TREE));
    }
  }, [open, isAdmin]);

  return (
    <Modal
      title={editingRole ? '编辑角色' : '新增角色'}
      open={open}
      onOk={onOk}
      onCancel={onCancel}
      width={720}
      destroyOnHidden
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="name" label="角色名称" rules={[{ required: true, message: '请输入角色名称' }]}>
              <Input placeholder="请输入角色名称" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="data_scope" label="数据范围">
              <Select options={DATA_SCOPE_OPTIONS.map(o => ({ label: o.label, value: o.value }))} placeholder="选择数据范围" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="sort_order" label="排序号">
              <Input type="number" placeholder="数字越小越靠前" />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="is_template" label="保存为模板" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="status" label="启用状态" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="description" label="描述">
          <Input.TextArea rows={2} placeholder="角色描述" />
        </Form.Item>

        <Form.Item label="权限配置">
          <PermissionTree checkedKeys={checkedKeys} onCheck={onCheckChange} />
        </Form.Item>

        <Divider titlePlacement="left" plain style={{ fontSize: 13 }}>字段可见性</Divider>
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 12 }}>
          控制该角色在客户列表中能看到哪些字段。未勾选 = 该角色看不到对应列。
        </Text>
        {FIELD_VISIBILITY_KEYS.map(fk => (
          <div key={fk.key} style={{ marginBottom: 8 }}>
            <Checkbox
              checked={fieldVisibility[fk.key] ?? true}
              onChange={(e) => onFieldVisibilityChange(fk.key, e.target.checked)}
            >
              {fk.label}
            </Checkbox>
          </div>
        ))}
      </Form>
    </Modal>
  );
};

export default RoleFormModal;
