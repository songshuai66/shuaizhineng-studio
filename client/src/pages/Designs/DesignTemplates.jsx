import { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, message, Popconfirm, Card, Select, Tooltip, Modal, Segmented } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, StarOutlined, StarFilled, CopyOutlined, EyeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import request from '../../utils/request';
import ExportTemplateEditor from './ExportTemplateEditor';

export default function DesignTemplates() {
  const navigate = useNavigate();
  const [templateType, setTemplateType] = useState('quote');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [groupFilter, setGroupFilter] = useState('room');
  const [editorVisible, setEditorVisible] = useState(false);
  const [editId, setEditId] = useState(null);

  // 报价模板：详情弹窗
  const [quoteDetailVisible, setQuoteDetailVisible] = useState(false);
  const [quoteDetail, setQuoteDetail] = useState(null);

  const fetchQuoteTemplates = async () => {
    setLoading(true);
    try {
      const res = await request.get('/design-templates', { params: { type: 'quote', pageSize: 100 } });
      setData(res.data?.list || []);
    } catch { message.error('加载失败'); }
    setLoading(false);
  };

  const fetchExportTemplates = async () => {
    setLoading(true);
    try {
      const res = await request.get('/export-templates', { params: { group_mode: groupFilter } });
      setData(res.data?.list || []);
    } catch { message.error('加载失败'); }
    setLoading(false);
  };

  useEffect(() => {
    if (templateType === 'quote') fetchQuoteTemplates();
    else fetchExportTemplates();
  }, [templateType, groupFilter]);

  // 报价模板操作
  const handleEditQuote = (record) => {
    sessionStorage.setItem('edit_template_id', record.id);
    sessionStorage.setItem('edit_template_data', JSON.stringify({
      name: record.name,
      items: record.items,
      product_count: record.product_count,
      total_price: record.total_price,
    }));
    navigate('/designs/ai-quote?edit_template=' + record.id);
  };

  const handleDeleteQuote = async (id) => {
    await request.delete(`/design-templates/${id}`).catch(() => {});
    fetchQuoteTemplates();
    message.success('已删除');
  };

  const handleViewQuote = (record) => {
    let items = [];
    try { items = typeof record.items === 'string' ? JSON.parse(record.items) : record.items; } catch {}
    setQuoteDetail({ ...record, items });
    setQuoteDetailVisible(true);
  };

  // 导出模板操作
  const handleSetDefault = async (id) => {
    await request.put(`/export-templates/set-default/${id}`).catch(() => {});
    fetchExportTemplates();
    message.success('已设为默认');
  };

  const handleDeleteExport = async (id) => {
    await request.delete(`/export-templates/${id}`).catch(() => {});
    fetchExportTemplates();
    message.success('已删除');
  };

  const handleCopyExport = async (record) => {
    try {
      await request.post('/export-templates', {
        name: `${record.name} (副本)`,
        description: record.description,
        group_mode: record.group_mode,
        config: typeof record.config === 'string' ? JSON.parse(record.config) : record.config,
      });
      fetchExportTemplates();
      message.success('已复制');
    } catch { message.error('复制失败'); }
  };

  const quoteColumns = [
    { title: '模板名称', dataIndex: 'name', align: 'center' },
    { title: '产品数', dataIndex: 'product_count', width: 80, align: 'center' },
    { title: '总价', dataIndex: 'total_price', width: 100, align: 'center', render: v => `¥${Number(v || 0).toFixed(2)}` },
    { title: '创建时间', dataIndex: 'created_at', width: 160, align: 'center' },
    { title: '操作', width: 160, align: 'center', render: (_, r) => (
      <Space size={0}>
        <Tooltip title="查看产品"><Button type="text" size="small" icon={<EyeOutlined />} onClick={() => handleViewQuote(r)} /></Tooltip>
        <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => handleEditQuote(r)} /></Tooltip>
        <Popconfirm title="确定删除？" onConfirm={() => handleDeleteQuote(r.id)}>
          <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} /></Tooltip>
        </Popconfirm>
      </Space>
    )},
  ];

  const exportColumns = [
    { title: '模板名称', dataIndex: 'name', align: 'center' },
    { title: '分组模式', dataIndex: 'group_mode', width: 100, align: 'center',
      render: v => <Tag color={v === 'room' ? 'blue' : v === 'category' ? 'green' : 'default'}>
        {v === 'room' ? '按房间' : v === 'category' ? '按分类' : '不分组'}
      </Tag> },
    { title: '默认', dataIndex: 'is_default', width: 60, align: 'center',
      render: (v, r) => v === 1
        ? <StarFilled style={{ color: '#faad14' }} />
        : <Tooltip title="设为默认"><Button type="text" size="small" icon={<StarOutlined />} onClick={() => handleSetDefault(r.id)} /></Tooltip> },
    { title: '更新时间', dataIndex: 'updated_at', width: 150, align: 'center' },
    { title: '操作', width: 140, align: 'center', render: (_, r) => (
      <Space size={0}>
        <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => { setEditId(r.id); setEditorVisible(true); }} /></Tooltip>
        <Tooltip title="复制"><Button type="text" size="small" icon={<CopyOutlined />} onClick={() => handleCopyExport(r)} /></Tooltip>
        <Popconfirm title="确定删除？" onConfirm={() => handleDeleteExport(r.id)}>
          <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} /></Tooltip>
        </Popconfirm>
      </Space>
    )},
  ];

  return (
    <div data-dev="模板管理 | design_templates">
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space>
          <Segmented value={templateType} onChange={setTemplateType}
            options={[
              { label: '报价模板', value: 'quote' },
              { label: '导出模板', value: 'export' },
            ]} />
          {templateType === 'export' && (
            <Select value={groupFilter} onChange={setGroupFilter} style={{ width: 120 }}
              options={[
                { label: '按房间', value: 'room' },
                { label: '按分类', value: 'category' },
                { label: '不分组', value: 'none' },
              ]} />
          )}
          {templateType === 'export' && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditId(null); setEditorVisible(true); }}>
              新建模板
            </Button>
          )}
        </Space>
      </Card>

      <Table dataSource={data} columns={templateType === 'quote' ? quoteColumns : exportColumns}
        rowKey="id" loading={loading} pagination={{ pageSize: 20 }} size="small" />

      {/* 报价模板：产品详情弹窗 */}
      <Modal title={`「${quoteDetail?.name || ''}」产品明细`} open={quoteDetailVisible}
        onCancel={() => setQuoteDetailVisible(false)} footer={null} width={720}
        data-dev="模板管理 > 报价模板详情 | quote_template_detail">
        {quoteDetail && (
          <Table dataSource={quoteDetail.items || []} rowKey={(r, i) => r.id || i} size="small"
            columns={[
              { title: '产品名称', dataIndex: 'name', ellipsis: true },
              { title: '品牌', dataIndex: 'brand_name', width: 80 },
              { title: '房间', dataIndex: 'room', width: 80 },
              { title: '数量', dataIndex: 'quantity', width: 60, align: 'center' },
              { title: '单价', dataIndex: 'unit_price', width: 80, align: 'right', render: v => `¥${Number(v || 0).toFixed(0)}` },
            ]}
            pagination={false} summary={() => (
              <Table.Summary.Row>
                <Table.Summary.Cell index={0} colSpan={4} align="right"><strong>合计</strong></Table.Summary.Cell>
                <Table.Summary.Cell index={4} align="right">
                  <strong>¥{Number(quoteDetail.total_price || 0).toFixed(2)}</strong>
                </Table.Summary.Cell>
              </Table.Summary.Row>
            )} />
        )}
      </Modal>

      {/* 导出模板编辑器 */}
      <ExportTemplateEditor
        visible={editorVisible}
        editId={editId}
        groupMode={groupFilter}
        onClose={(saved) => { setEditorVisible(false); if (saved) fetchExportTemplates(); }}
      />
    </div>
  );
}
