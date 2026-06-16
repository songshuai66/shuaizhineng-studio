import React, { useState, useEffect } from 'react';
import { Button, Modal, Form, Input, Select, Switch, Row, Col, Card, Tag, message, Popconfirm, Typography, Empty, Spin, Tooltip } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, CheckCircleOutlined, FileSearchOutlined, AuditOutlined, NodeIndexOutlined } from '@ant-design/icons';
import request from '../../utils/request';

const { Text } = Typography;

const CONFIG = {
  inspection: {
    apiPath: '/inspection-templates',
    dataDev: '巡检模板',
    dataDevPrefix: 'inspections',
    icon: FileSearchOutlined,
    title: '巡检模板',
    itemLabel: '巡检项目',
    itemUnit: '个检查项',
    placeholder: '水电走线是否规范\n开关面板是否牢固\n网络信号是否覆盖\n防水层是否完好\n管道接口是否密封\n...',
  },
  acceptance: {
    apiPath: '/acceptance-templates',
    dataDev: '验收模板',
    dataDevPrefix: 'acceptances',
    icon: AuditOutlined,
    title: '验收模板',
    itemLabel: '验收项目',
    itemUnit: '个验收项',
    placeholder: '所有功能测试通过\n外观无明显瑕疵/划痕\n施工工艺符合标准规范\n现场清理修复完毕\n客户确认签字\n...',
  },
};

function parseItems(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try { const parsed = JSON.parse(raw); return Array.isArray(parsed) ? parsed : []; } catch { return raw.split('\n').filter(Boolean); }
}

function parseNodeIds(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try { const parsed = JSON.parse(raw); return Array.isArray(parsed) ? parsed : []; } catch { return []; }
}

export default function TemplateManager({ type }) {
  const cfg = CONFIG[type];
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form] = Form.useForm();
  const [nodeOptions, setNodeOptions] = useState([]);
  const [nodesLoading, setNodesLoading] = useState(false);
  const [templateOptions, setTemplateOptions] = useState([]);
  const [nodeMapByTemplate, setNodeMapByTemplate] = useState({});
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await request.get(cfg.apiPath);
      setData(Array.isArray(res.data) ? res.data : (res.data?.list || []));
    } catch { message.error('加载失败'); }
    setLoading(false);
  };

  const fetchNodeOptions = async () => {
    setNodesLoading(true);
    try {
      const [nRes, tRes] = await Promise.all([
        request.get('/category-nodes'),
        request.get('/project-categories'),
      ]);
      const nodes = Array.isArray(nRes.data) ? nRes.data : (nRes.data?.list || []);
      const tpls = Array.isArray(tRes.data) ? tRes.data : (tRes.data?.list || []);
      const tplMap = {};
      tpls.forEach(t => { tplMap[t.id] = t.name; });
      setTemplateOptions(tpls.map(t => ({ label: t.name, value: t.id })));
      const groups = {};
      const nodeMap = {};
      nodes.forEach(n => {
        const tplName = tplMap[n.template_id] || '未分类';
        if (!groups[tplName]) groups[tplName] = [];
        groups[tplName].push({ label: n.name, value: n.id });
        if (!nodeMap[n.template_id]) nodeMap[n.template_id] = [];
        nodeMap[n.template_id].push({ label: n.name, value: n.id });
      });
      setNodeOptions(Object.entries(groups).map(([label, children]) => ({ label, options: children })));
      setNodeMapByTemplate(nodeMap);
    } catch { setNodeOptions([]); setTemplateOptions([]); setNodeMapByTemplate({}); }
    setNodesLoading(false);
  };

  useEffect(() => { fetchData(); fetchNodeOptions(); }, []);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (typeof values.items === 'string') {
        try { values.items = JSON.parse(values.items); } catch { values.items = values.items.split('\n').filter(Boolean); }
      }
      if (editItem) {
        await request.put(`${cfg.apiPath}/${editItem.id}`, values);
      } else {
        await request.post(cfg.apiPath, values);
      }
      message.success('保存成功'); setModalOpen(false); form.resetFields(); setEditItem(null); fetchData();
    } catch (e) { if (e?.errorFields) return; message.error(e?.message || '操作失败'); }
  };

  const handleDelete = async (id) => {
    try { await request.delete(`${cfg.apiPath}/${id}`); message.success('删除成功'); fetchData(); } catch { message.error('删除失败'); }
  };

  const handleToggleStatus = async (record, checked) => {
    try {
      await request.put(`${cfg.apiPath}/${record.id}`, { ...record, status: checked ? 1 : 0 });
      setData(prev => prev.map(item => item.id === record.id ? { ...item, status: checked ? 1 : 0 } : item));
    } catch { message.error('更新失败'); }
  };

  const getNodeNames = (nodeIds) => {
    if (!nodeIds || nodeIds.length === 0) return [];
    return nodeIds.map(id => {
      for (const group of nodeOptions) {
        const found = group.options.find(o => o.value === id);
        if (found) return found.label;
      }
      return `#${id}`;
    });
  };

  const Icon = cfg.icon;

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }} data-dev={`${cfg.dataDev} > 操作栏 | ${cfg.dataDevPrefix}:toolbar`}>
        <Row align="middle" gutter={12}>
          <Col>
            <Text strong style={{ fontSize: 15 }}><Icon style={{ marginRight: 6 }} />{cfg.title}</Text>
            <Text type="secondary" style={{ marginLeft: 8, fontSize: 12 }}>共 {data.length} 个模板</Text>
          </Col>
          <Col>
            <Button type="primary" icon={<PlusOutlined />} data-dev={`${cfg.dataDev} > 新增按钮 | btn-add`} onClick={() => { setEditItem(null); form.resetFields(); setModalOpen(true); }}>新增模板</Button>
          </Col>
        </Row>
      </Card>

      {loading ? null : data.length === 0 ? (
        <Empty description={`暂无${cfg.title}`} style={{ padding: 40 }} />
      ) : (
        <Row gutter={[16, 16]}>
          {data.map(item => {
            const items = parseItems(item.items);
            const nodeIds = parseNodeIds(item.node_ids);
            const nodeNames = getNodeNames(nodeIds);
            return (
              <Col span={12} key={item.id}>
                <Card
                  size="small"
                  data-dev={`${cfg.dataDev} > 卡片 > ${item.name} | card:${item.id}`}
                  styles={{ body: { padding: '16px 20px' } }}
                  style={{ borderLeft: `3px solid ${item.status === 1 ? '#52c41a' : '#d9d9d9'}` }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Text strong style={{ fontSize: 15 }}>{item.name}</Text>
                      <div style={{ marginTop: 4, display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                        <Text type="secondary" style={{ fontSize: 11 }}>{items.length} {cfg.itemUnit}</Text>
                        {nodeNames.length > 0 && (
                          <span style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                            <NodeIndexOutlined style={{ fontSize: 11, color: '#8c8c8c' }} />
                            {nodeNames.slice(0, 3).map((name, i) => (
                              <Tag key={i} color="geekblue" style={{ fontSize: 10 }}>{name}</Tag>
                            ))}
                            {nodeNames.length > 3 && <Text type="secondary" style={{ fontSize: 10 }}>+{nodeNames.length - 3}</Text>}
                          </span>
                        )}
                      </div>
                    </div>
                    <Switch size="small" checked={item.status === 1} checkedChildren="启用" unCheckedChildren="禁用" onChange={c => handleToggleStatus(item, c)} style={{ flexShrink: 0 }} />
                  </div>

                  {items.length > 0 && (
                    <div style={{ background: '#f9fafb', borderRadius: 6, padding: '8px 12px', maxHeight: 180, overflow: 'auto' }}>
                      {items.map((it, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, padding: '3px 0', fontSize: 12, color: '#555', borderBottom: i < items.length - 1 ? '1px solid #eee' : 'none' }}>
                          <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 12, marginTop: 3, flexShrink: 0 }} />
                          <span style={{ lineHeight: 1.5 }}>{it}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end', gap: 4, borderTop: '1px solid #f0f0f0', paddingTop: 8 }}>
                    <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />}
                      onClick={() => {
                        setEditItem(item);
                        const formVals = { ...item, node_ids: parseNodeIds(item.node_ids) };
                        if (typeof formVals.items !== 'string') formVals.items = Array.isArray(formVals.items) ? formVals.items.join('\n') : '';
                        form.setFieldsValue(formVals); setModalOpen(true);
                      }} /></Tooltip>
                    <Popconfirm title="确定删除？" onConfirm={() => handleDelete(item.id)}>
                      <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} /></Tooltip>
                    </Popconfirm>
                  </div>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}

      <Modal title={editItem ? `编辑${cfg.title}` : `新增${cfg.title}`} open={modalOpen} onOk={handleSubmit}
        onCancel={() => { setModalOpen(false); form.resetFields(); setEditItem(null); }} width={560} destroyOnHidden
        data-dev={`${cfg.dataDev} > 弹窗 | ${cfg.dataDevPrefix}:modal`}>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="模板名称" rules={[{ required: true, message: '请输入' }]} data-dev={`${cfg.dataDev} > 弹窗 > 名称 | name`}><Input placeholder={`如：水电阶段${type === 'inspection' ? '巡检' : '验收'}`} /></Form.Item>
          <Form.Item name="node_ids" label="应用于节点" data-dev={`${cfg.dataDev} > 弹窗 > 应用于节点 | node_ids`}>
            <Select
              placeholder="选择项目类别"
              options={templateOptions}
              allowClear
              showSearch
              optionFilterProp="label"
              value={selectedTemplate}
              onChange={(v) => { setSelectedTemplate(v); form.setFieldValue('node_ids', []); }}
              loading={nodesLoading}
              notFoundContent={nodesLoading ? <Spin size="small" /> : '暂无项目类别'}
              style={{ marginBottom: 8 }}
            />
            <Select
              mode="multiple"
              placeholder={selectedTemplate ? "选择该类下的节点" : "请先选择项目类别"}
              options={selectedTemplate ? (nodeMapByTemplate[selectedTemplate] || []) : []}
              disabled={!selectedTemplate}
              allowClear
              showSearch
              optionFilterProp="label"
              filterOption={(input, option) => (option?.label ?? '').includes(input)}
              loading={nodesLoading}
              notFoundContent={nodesLoading ? <Spin size="small" /> : '暂无节点数据'}
            />
          </Form.Item>
          <Form.Item name="items" label={`${cfg.itemLabel}（每行一个）`} data-dev={`${cfg.dataDev} > 弹窗 > 项目 | items`}>
            <Input.TextArea rows={type === 'inspection' ? 6 : 8} placeholder={cfg.placeholder} />
          </Form.Item>
          <Form.Item name="status" label="状态" valuePropName="checked" initialValue={1} getValueFromEvent={v => v ? 1 : 0} data-dev={`${cfg.dataDev} > 弹窗 > 状态 | status`}><Switch checkedChildren="启用" unCheckedChildren="禁用" defaultChecked /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
