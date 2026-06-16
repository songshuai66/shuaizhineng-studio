import React from 'react';
import { Input, Switch, Form } from 'antd';
import SimpleCrudPage from '../../components/SimpleCrudPage';

export default function ViewConfig() {
  return (
    <SimpleCrudPage
      apiPath="/design-views"
      title="视图管理"
      addLabel="新增视图"
      modalTitle={{ add: '新增视图', edit: '编辑视图' }}
      columns={[
        { title: '序号', render: (_, __, i) => i + 1, width: 60, align: 'center' },
        { title: '视图名称', dataIndex: 'name', width: 160, align: 'center' },
        { title: '描述', dataIndex: 'description', width: 280, ellipsis: true },
        {
          title: '状态', dataIndex: 'status', width: 80, align: 'center',
          render: v => v === 1 ? <span style={{ color: '#52c41a' }}>启用</span> : <span style={{ color: '#ff4d4f' }}>禁用</span>,
        },
        { title: '排序', dataIndex: 'sort_order', width: 60, align: 'center' },
      ]}
      renderForm={() => (
        <>
          <Form.Item name="name" label="视图名称" rules={[{ required: true, message: '请输入' }]}>
            <Input placeholder="如：开关布局" />
          </Form.Item>
          <Form.Item name="description" label="导览描述">
            <Input.TextArea rows={3} placeholder="导览页的简介文案" />
          </Form.Item>
          <Form.Item name="sort_order" label="排序值" initialValue={0}>
            <Input type="number" />
          </Form.Item>
          <Form.Item name="status" label="状态" valuePropName="checked" initialValue={1} getValueFromEvent={v => v ? 1 : 0}>
            <Switch checkedChildren="启用" unCheckedChildren="禁用" defaultChecked />
          </Form.Item>
        </>
      )}
      dataDev="视图管理 | view_config"
    />
  );
}
