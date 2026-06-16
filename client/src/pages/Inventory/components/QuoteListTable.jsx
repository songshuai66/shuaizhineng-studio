import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, InputNumber, Select, Input, Space, Card, message, Popconfirm, Tooltip, DatePicker, Tag, Upload, Tabs } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ImportOutlined, InboxOutlined, ShoppingCartOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import * as XLSX from 'xlsx';
import request from '../../../utils/request';

const { Dragger } = Upload;

export default function QuoteListTable({ suppliers, products }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form] = Form.useForm();
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchSupplier, setBatchSupplier] = useState(null);
  const [batchText, setBatchText] = useState('');
  const [batchPreview, setBatchPreview] = useState([]);
  const [batchLoading, setBatchLoading] = useState(false);
  const [poModalOpen, setPoModalOpen] = useState(false);
  const [poFromQuote, setPoFromQuote] = useState(null);
  const [poProjectId, setPoProjectId] = useState(null);
  const [poQuantity, setPoQuantity] = useState(1);
  const [projects, setProjects] = useState([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await request.get('/supplier-quotations', { params: { pageSize: 9999 } });
      setData(res.data?.list || []);
    } catch { message.error('加载报价失败'); }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    (async () => {
      try { const res = await request.get('/projects/all'); setProjects(res.data || []); }
      catch { message.error('加载项目失败'); }
    })();
  }, []);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (values.quoted_date) values.quoted_date = values.quoted_date.format('YYYY-MM-DD');
      if (editItem) {
        await request.put(`/supplier-quotations/${editItem.id}`, values);
      } else {
        await request.post('/supplier-quotations', values);
      }
      message.success('保存成功'); setModalOpen(false); form.resetFields(); setEditItem(null); fetchData();
    } catch (e) { if (e?.errorFields) return; message.error('操作失败'); }
  };

  const handleDelete = async (id) => {
    try { await request.delete(`/supplier-quotations/${id}`); message.success('删除成功'); fetchData(); }
    catch { message.error('删除失败'); }
  };

  const parseRows = (rows, supplierId) => {
    if (!supplierId) { message.warning('请先选择供应商'); return; }
    const parsed = rows.map((row, i) => {
      const name = String(row[0] || '').trim();
      const model = String(row[1] || '').trim();
      const price = parseFloat(row[2]) || 0;
      if (!name) return null;
      const match = products.find(p => {
        const nm = (p.name || '').toLowerCase();
        const md = (p.model || '').toLowerCase();
        const qn = name.toLowerCase();
        const qm = model.toLowerCase();
        return nm === qn || (nm.includes(qn) && (!qm || md.includes(qm)));
      });
      return { key: i, name, model, price, product_id: match?.id || null, product_name: match ? `${match.name} ${match.model || ''}` : null, matched: !!match };
    }).filter(Boolean);
    setBatchPreview(parsed);
  };

  const parseBatchText = () => {
    const lines = batchText.trim().split('\n').filter(Boolean);
    const rows = lines.map(line => line.split(/[\t,]+|\s{2,}/).map(s => s.trim()).filter(Boolean));
    parseRows(rows, batchSupplier);
  };

  const handleExcelUpload = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1 }).slice(1);
        parseRows(rows, batchSupplier);
      } catch { message.error('Excel 解析失败，请确认文件格式'); }
    };
    reader.readAsArrayBuffer(file);
    return false;
  };

  const handleBatchImport = async () => {
    const matched = batchPreview.filter(p => p.matched && p.price > 0);
    if (matched.length === 0) { message.warning('没有可导入的报价'); return; }
    setBatchLoading(true);
    try {
      await request.post('/supplier-quotations/batch', {
        supplier_id: batchSupplier,
        items: matched.map(p => ({ product_id: p.product_id, unit_price: p.price })),
        quoted_date: dayjs().format('YYYY-MM-DD'),
      });
      message.success(`成功导入 ${matched.length} 条报价`);
      setBatchOpen(false); setBatchText(''); setBatchPreview([]); setBatchSupplier(null); fetchData();
    } catch { message.error('导入失败'); }
    setBatchLoading(false);
  };

  const handleCreatePoFromQuote = async () => {
    if (!poProjectId) { message.warning('请选择项目'); return; }
    try {
      await request.post('/purchase-orders', {
        supplier_id: poFromQuote.supplier_id,
        project_id: poProjectId,
        items: [{
          product_id: poFromQuote.product_id,
          name: poFromQuote.product_name,
          model: poFromQuote.model,
          quantity: poQuantity,
          unit_price: poFromQuote.unit_price,
          total_price: poFromQuote.unit_price * poQuantity,
        }],
      });
      message.success('采购单已生成');
      setPoModalOpen(false);
    } catch { message.error('生成采购单失败'); }
  };

  const columns = [
    { title: '供应商', dataIndex: 'supplier_name', width: 140, align: 'center' },
    { title: '产品名称', dataIndex: 'product_name', ellipsis: true },
    { title: '规格/型号', dataIndex: 'model', width: 120, align: 'center' },
    { title: '报价', dataIndex: 'unit_price', width: 110, align: 'right', render: v => <span style={{ fontWeight: 600, color: '#1677ff' }}>¥{Number(v || 0).toFixed(2)}</span> },
    { title: '报价日期', dataIndex: 'quoted_date', width: 110, align: 'center' },
    { title: '备注', dataIndex: 'remark', ellipsis: true, width: 150 },
    { title: '操作', width: 100, align: 'center', render: (_, r) => (
      <Space size={0}>
        <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => { setEditItem(r); form.setFieldsValue({ ...r, quoted_date: r.quoted_date ? dayjs(r.quoted_date) : null }); setModalOpen(true); }} /></Tooltip>
        <Tooltip title="生成采购单"><Button type="text" size="small" icon={<ShoppingCartOutlined />} onClick={() => { setPoFromQuote(r); setPoModalOpen(true); }} /></Tooltip>
        <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}>
          <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} /></Tooltip>
        </Popconfirm>
      </Space>
    )},
  ];

  return (
    <>
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditItem(null); form.resetFields(); setModalOpen(true); }} data-dev="供应商报价 > 报价列表 | 新增报价">新增报价</Button>
          <Button icon={<ImportOutlined />} onClick={() => { setBatchSupplier(null); setBatchText(''); setBatchPreview([]); setBatchOpen(true); }} data-dev="供应商报价 > 报价列表 | 批量导入">批量导入</Button>
        </Space>
      </Card>
      <Table dataSource={data} columns={columns} rowKey="id" loading={loading}
        pagination={{ pageSize: 20, showTotal: t => `共 ${t} 条` }} size="small" data-dev="供应商报价 > 报价列表 | 报价表格" />

      <Modal title={editItem ? '编辑报价' : '新增报价'} open={modalOpen} onOk={handleSubmit}
        onCancel={() => { setModalOpen(false); form.resetFields(); setEditItem(null); }} width={520} destroyOnHidden>
        <Form form={form} layout="vertical">
          <Form.Item name="supplier_id" label="供应商" rules={[{ required: true, message: '请选择' }]}>
            <Select showSearch optionFilterProp="label" options={suppliers.map(s => ({ label: s.name, value: s.id }))} placeholder="选择供应商" />
          </Form.Item>
          <Form.Item name="product_id" label="产品" rules={[{ required: true, message: '请选择' }]}>
            <Select showSearch optionFilterProp="label" options={products.map(p => ({ label: `${p.name} ${p.model || ''}`, value: p.id }))} placeholder="搜索选择产品" />
          </Form.Item>
          <Form.Item name="unit_price" label="报价单价" rules={[{ required: true, message: '请输入' }]}>
            <InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" placeholder="0.00" />
          </Form.Item>
          <Form.Item name="quoted_date" label="报价日期"><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="remark" label="备注"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      <Modal title="批量导入报价" open={batchOpen} onOk={handleBatchImport} confirmLoading={batchLoading}
        onCancel={() => { setBatchOpen(false); setBatchText(''); setBatchPreview([]); }} width={760} destroyOnHidden>
        <Space direction="vertical" style={{ width: '100%' }} size={12}>
          <div>
            <div style={{ marginBottom: 4, fontWeight: 600 }}>选择供应商</div>
            <Select showSearch optionFilterProp="label" value={batchSupplier} onChange={v => { setBatchSupplier(v); setBatchPreview([]); }} style={{ width: '100%' }}
              options={suppliers.map(s => ({ label: s.name, value: s.id }))} placeholder="选择供应商" />
          </div>
          <Tabs items={[
            { key: 'paste', label: '粘贴文本', children: (
              <Space direction="vertical" style={{ width: '100%' }}>
                <Input.TextArea rows={8} value={batchText} onChange={e => setBatchText(e.target.value)}
                  placeholder="产品名称 型号 单价\n开关面板 WS-001 12.5\n人体传感器 SS-002 50\n筒灯 DL-003 35" />
                <Button onClick={parseBatchText} disabled={!batchText.trim()}>解析预览</Button>
              </Space>
            )},
            { key: 'excel', label: '上传 Excel', children: (
              <Dragger accept=".xlsx,.xls,.csv" beforeUpload={handleExcelUpload} showUploadList={false} style={{ padding: '20px 0' }}>
                <p className="ant-upload-drag-icon"><InboxOutlined style={{ fontSize: 36, color: '#1677ff' }} /></p>
                <p>点击或拖拽 Excel 文件到此区域</p>
                <p style={{ color: '#999', fontSize: 12 }}>支持 .xlsx / .xls / .csv，第一行为表头，列顺序：名称、型号、单价</p>
              </Dragger>
            )},
          ]} />
          {batchPreview.length > 0 && (
            <div>
              <div style={{ marginBottom: 8, fontWeight: 600 }}>
                预览（{batchPreview.filter(p => p.matched).length} 条可导入）
                {batchPreview.filter(p => !p.matched).length > 0 && <Tag color="red" style={{ marginLeft: 8 }}>{batchPreview.filter(p => !p.matched).length} 条未匹配</Tag>}
              </div>
              <Table dataSource={batchPreview} rowKey="key" size="small" pagination={false}
                columns={[
                  { title: '名称', dataIndex: 'name', width: 120 },
                  { title: '型号', dataIndex: 'model', width: 100 },
                  { title: '单价', dataIndex: 'price', width: 80, render: v => v > 0 ? `¥${v}` : <Tag color="red">缺失</Tag> },
                  { title: '匹配', dataIndex: 'product_name', ellipsis: true, render: (v, r) => r.matched ? <Tag color="green">{v}</Tag> : <Tag color="red">未匹配</Tag> },
                ]} />
            </div>
          )}
        </Space>
      </Modal>

      <Modal title="生成采购单" open={poModalOpen} onOk={handleCreatePoFromQuote}
        onCancel={() => setPoModalOpen(false)} width={480} destroyOnHidden>
        {poFromQuote && (
          <div>
            <div style={{ marginBottom: 12, padding: 8, background: '#f5f5f5', borderRadius: 6 }}>
              <div><strong>供应商：</strong>{poFromQuote.supplier_name}</div>
              <div><strong>产品：</strong>{poFromQuote.product_name} {poFromQuote.model}</div>
              <div><strong>报价单价：</strong>¥{Number(poFromQuote.unit_price || 0).toFixed(2)}</div>
            </div>
            <div style={{ marginBottom: 12 }}>
              <div style={{ marginBottom: 4, fontWeight: 600 }}>关联项目</div>
              <Select showSearch optionFilterProp="label" value={poProjectId} onChange={setPoProjectId}
                style={{ width: '100%' }} placeholder="选择项目"
                options={projects.map(p => ({ label: p.name, value: p.id }))} />
            </div>
            <div>
              <div style={{ marginBottom: 4, fontWeight: 600 }}>采购数量</div>
              <InputNumber min={1} value={poQuantity} onChange={setPoQuantity} style={{ width: '100%' }} />
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
