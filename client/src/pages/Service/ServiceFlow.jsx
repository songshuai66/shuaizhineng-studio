import { useState, useEffect } from 'react';
import { Card, Tabs, Steps, Button, Modal, Form, Input, InputNumber, Switch, Space, message, ColorPicker, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import request from '../../utils/request';

export default function ServiceFlow() {
  const [businessLines, setBusinessLines] = useState([]);
  const [groupedData, setGroupedData] = useState({});
  const [activeLine, setActiveLine] = useState('智能整装');
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editNode, setEditNode] = useState(null);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await request.get('/service-status-templates');
      const data = res.data || {};
      setGroupedData(data);
      const lines = Object.keys(data);
      setBusinessLines(lines);
      if (lines.length > 0 && !lines.includes(activeLine)) setActiveLine(lines[0]);
    } catch (e) { message.error('加载失败'); }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const currentNodes = groupedData[activeLine] || [];

  const handleSaveNode = async () => {
    try {
      const values = await form.validateFields();
      if (editNode) {
        await request.put(`/service-status-templates/node/${editNode.id}`, {
          node_name: values.node_name,
          sort_order: values.sort_order,
          visible: values.visible !== false ? 1 : 0,
          required: values.required ? 1 : 0,
          color: typeof values.color === 'string' ? values.color : values.color?.toHexString?.() || '',
        });
        message.success('节点更新成功');
      } else {
        await request.post('/service-status-templates', {
          business_line: activeLine,
          node_name: values.node_name,
          sort_order: values.sort_order || currentNodes.length + 1,
          visible: values.visible !== false ? 1 : 0,
          required: values.required ? 1 : 0,
          color: typeof values.color === 'string' ? values.color : values.color?.toHexString?.() || '',
        });
        message.success('节点添加成功');
      }
      setModalOpen(false); setEditNode(null); form.resetFields(); fetchData();
    } catch (e) { if (e?.errorFields) return; message.error(e?.message || '操作失败'); }
  };

  const handleDelete = async (id) => {
    try { await request.delete(`/service-status-templates/${id}`); message.success('删除成功'); fetchData(); }
    catch (e) { message.error('删除失败'); }
  };

  const handleMove = async (index, direction) => {
    const newNodes = [...currentNodes];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= newNodes.length) return;
    [newNodes[index], newNodes[targetIndex]] = [newNodes[targetIndex], newNodes[index]];
    const updated = newNodes.map((n, i) => ({ ...n, sort_order: i + 1 }));
    await request.put(`/service-status-templates/${activeLine}`, { nodes: updated });
    message.success('排序更新成功');
    fetchData();
  };

  const stepItems = currentNodes.map((node, i) => ({
    title: node.node_name,
    status: node.visible ? 'process' : 'wait',
    description: (
      <Space size={4}>
        <Button type="text" size="small" icon={<EditOutlined />} onClick={() => { setEditNode(node); form.setFieldsValue({ node_name: node.node_name, sort_order: node.sort_order, visible: !!node.visible, required: !!node.required, color: node.color }); setModalOpen(true); }} />
        {i > 0 && <Button type="text" size="small" icon={<ArrowUpOutlined />} onClick={() => handleMove(i, -1)} />}
        {i < currentNodes.length - 1 && <Button type="text" size="small" icon={<ArrowDownOutlined />} onClick={() => handleMove(i, 1)} />}
        <Popconfirm title="确定删除？" onConfirm={() => handleDelete(node.id)}>
          <Button type="text" size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      </Space>
    ),
  }));

  return (
    <div>
      <Card
        title={
          <Tabs activeKey={activeLine} onChange={setActiveLine} items={businessLines.map(bl => ({ key: bl, label: bl }))} style={{ marginBottom: 0 }} />
        }
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditNode(null); form.resetFields(); setModalOpen(true); }}>新增节点</Button>
        }
      >
        <Steps current={currentNodes.length} items={stepItems} direction="vertical" size="small" />
      </Card>

      <Modal title={editNode ? '编辑节点' : '新增节点'} open={modalOpen} onOk={handleSaveNode} onCancel={() => { setModalOpen(false); setEditNode(null); form.resetFields(); }} destroyOnHidden>
        <Form form={form} layout="vertical">
          <Form.Item name="node_name" label="节点名称" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="sort_order" label="排序号"><InputNumber min={1} /></Form.Item>
          <Space>
            <Form.Item name="visible" label="可见" valuePropName="checked" initialValue={true}><Switch /></Form.Item>
            <Form.Item name="required" label="必填" valuePropName="checked" initialValue={false}><Switch /></Form.Item>
          </Space>
          <Form.Item name="color" label="颜色"><ColorPicker /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
