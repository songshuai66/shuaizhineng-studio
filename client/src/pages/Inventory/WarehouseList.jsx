import React, { useMemo } from 'react';
import { Input, Switch, Tag, Form } from 'antd';
import SimpleCrudPage from '../../components/SimpleCrudPage';

export default function WarehouseList() {
  const columns = useMemo(() => [
    { title: '序号', render: (_, __, i) => i + 1, width: 60, align: 'center' },
    { title: '仓库名称', dataIndex: 'name', align: 'center' },
    { title: '地址', dataIndex: 'address', ellipsis: true, align: 'center' },
    { title: '备注', dataIndex: 'remark', ellipsis: true, align: 'center' },
    { title: '状态', dataIndex: 'status', width: 80, align: 'center', render: v => v === 1 ? <Tag color="green">启用</Tag> : <Tag color="red">禁用</Tag> },
  ], []);

  return (
    <SimpleCrudPage
      apiPath="/warehouses"
      title="仓库管理"
      addLabel="新增仓库"
      modalTitle={{ add: '新增仓库', edit: '编辑仓库' }}
      columns={columns}
      renderForm={() => (
        <>
          <Form.Item name="name" label="仓库名称" rules={[{ required: true, message: '请输入' }]}><Input /></Form.Item>
          <Form.Item name="address" label="地址"><Input /></Form.Item>
          <Form.Item name="manager_id" label="负责人ID"><Input placeholder="用户ID（可选）" /></Form.Item>
          <Form.Item name="remark" label="备注"><Input.TextArea rows={3} /></Form.Item>
          <Form.Item name="status" label="状态" valuePropName="checked" initialValue={1} getValueFromEvent={v => v ? 1 : 0}><Switch checkedChildren="启用" unCheckedChildren="禁用" defaultChecked /></Form.Item>
        </>
      )}
    />
  );
}
