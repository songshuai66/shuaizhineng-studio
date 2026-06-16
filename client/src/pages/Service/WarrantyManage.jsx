import { useState, useEffect, useCallback } from 'react';
import { Table, Button, Modal, Form, InputNumber, Select, Space, Tag, message, Popconfirm, Card, Row, Col, Statistic, Tabs } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SafetyOutlined, ClockCircleOutlined, WarningOutlined, SettingOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import request from '../../utils/request';
import { WARRANTY_SOURCES, WARRANTY_CATEGORIES } from './constants';

function ProductWarrantyTab() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form] = Form.useForm();
  const [batchForm] = Form.useForm();
  const [suppliers, setSuppliers] = useState([]);
  const [categories, setCategories] = useState([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, warrantyRes] = await Promise.all([
        request.get('/products', { params: { pageSize: 9999 } }),
        request.get('/product-warranties'),
      ]);
      const products = prodRes.data?.list || [];
      const warranties = warrantyRes.data || [];
      const warrantyMap = {};
      warranties.forEach(w => {
        if (!warrantyMap[w.product_id]) warrantyMap[w.product_id] = [];
        warrantyMap[w.product_id].push(w);
      });

      // 每个产品生成一行：优先厂家质保，否则默认我方质保
      const rows = products.map(p => {
        const records = warrantyMap[p.id] || [];
        const mfrWarranty = records.find(w => w.warranty_type === 'manufacturer');
        const ourWarranty = records.find(w => w.warranty_type === 'ours');

        // 默认规则：有厂家质保记录 → 厂家质保，否则 → 我方质保
        const effectiveType = mfrWarranty ? 'manufacturer' : 'ours';
        const effectiveRecord = mfrWarranty || ourWarranty;
        const warrantyMonths = effectiveRecord?.warranty_period_months || p.warranty_months || null;

        return {
          key: p.id,
          product_id: p.id,
          product_name: p.name,
          model: p.model,
          category_id: p.category_id,
          category_name: p.category_name || '',
          warranty_type: effectiveType,
          warranty_period_months: warrantyMonths,
          warranty_category: effectiveRecord?.warranty_category || p.warranty_category || null,
          supplier_id: effectiveRecord?.supplier_id || null,
          supplier_name: effectiveRecord?.supplier_name || null,
          has_explicit: !!effectiveRecord,
          record_id: effectiveRecord?.id || null,
          all_records: records,
        };
      });

      const cats = [...new Set(products.filter(p => p.category_name).map(p => p.category_name))];
      setCategories(cats.map(c => ({ label: c, value: c })));
      setData(rows);
    } catch (e) { message.error('加载失败'); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); loadSuppliers(); }, [fetchData]);

  const loadSuppliers = async () => {
    try { const res = await request.get('/suppliers', { params: { pageSize: 9999 } }); setSuppliers((res.data?.list || []).map(s => ({ label: s.name, value: s.id }))); } catch {}
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        product_id: values.product_id,
        warranty_type: values.warranty_type,
        warranty_period_months: values.warranty_period_months || null,
        warranty_category: values.warranty_type === 'ours' ? values.warranty_category : null,
        supplier_id: values.supplier_id || null,
      };
      if (editItem) { await request.put(`/product-warranties/${editItem.record_id}`, payload); }
      else { await request.post('/product-warranties', payload); }
      message.success(editItem ? '更新成功' : '创建成功');
      setModalOpen(false); form.resetFields(); setEditItem(null); fetchData();
    } catch (e) { if (e?.errorFields) return; message.error(e?.message || '操作失败'); }
  };

  // 批量按分类设置我方质保
  const handleBatchSet = async () => {
    try {
      const values = await batchForm.validateFields();
      const targetProducts = data.filter(p => p.category_name === values.category_name);
      if (targetProducts.length === 0) { message.warning('该分类下无产品'); return; }

      let count = 0;
      for (const p of targetProducts) {
        const existingOurs = p.all_records.find(w => w.warranty_type === 'ours');
        if (existingOurs) {
          await request.put(`/product-warranties/${existingOurs.id}`, {
            warranty_type: 'ours',
            warranty_period_months: values.warranty_period_months,
            warranty_category: values.warranty_category,
            supplier_id: values.supplier_id || null,
          });
        } else {
          await request.post('/product-warranties', {
            product_id: p.product_id,
            warranty_type: 'ours',
            warranty_period_months: values.warranty_period_months,
            warranty_category: values.warranty_category,
            supplier_id: values.supplier_id || null,
          });
        }
        count++;
      }
      message.success(`已为 ${count} 个产品批量设置我方质保`);
      setBatchModalOpen(false); batchForm.resetFields(); fetchData();
    } catch (e) { if (e?.errorFields) return; message.error(e?.message || '操作失败'); }
  };

  const columns = [
    { title: '产品', dataIndex: 'product_name', key: 'product_name', ellipsis: true, className: 'col-left' },
    { title: '型号', dataIndex: 'model', key: 'model', width: 120 },
    { title: '分类', dataIndex: 'category_name', key: 'category_name', width: 100, render: v => v ? <Tag>{v}</Tag> : '-' },
    { title: '质保方式', dataIndex: 'warranty_type', key: 'warranty_type', width: 100,
      render: (v, r) => r.has_explicit
        ? <Tag color={v === 'manufacturer' ? 'blue' : 'green'}>{v === 'manufacturer' ? '厂家质保' : '我方质保'}</Tag>
        : <Tag color="orange">默认我方</Tag> },
    { title: '质保月数', dataIndex: 'warranty_period_months', key: 'warranty_period_months', width: 80,
      render: v => v ? `${v}个月` : <span style={{ color: '#86868b' }}>未设</span> },
    { title: '我方分类', dataIndex: 'warranty_category', key: 'warranty_category', width: 110, render: v => v ? <Tag color="purple">{v}</Tag> : '-' },
    { title: '供货供应商', dataIndex: 'supplier_name', key: 'supplier_name', width: 130,
      render: (v, r) => v ? <span>{v}</span> : <span style={{ color: '#86868b' }}>{r.supplier_id ? `供应商#${r.supplier_id}` : '未关联'}</span> },
    { title: '操作', key: 'action', width: 100, fixed: 'right',
      render: (_, r) => (
        <Space size={4}>
          <Button type="text" size="small" icon={<EditOutlined />}
            onClick={() => {
              setEditItem(r);
              form.setFieldsValue({
                product_id: r.product_id,
                warranty_type: r.warranty_type,
                warranty_period_months: r.warranty_period_months,
                warranty_category: r.warranty_category,
                supplier_id: r.supplier_id,
              });
              setModalOpen(true);
            }} />
          {r.has_explicit && (
            <Popconfirm title="确定删除？" onConfirm={async () => { await request.delete(`/product-warranties/${r.record_id}`); message.success('删除成功'); fetchData(); }}>
              <Button type="text" size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  const stats = { total: data.length, hasMfr: data.filter(d => d.warranty_type === 'manufacturer' && d.has_explicit).length, hasOurs: data.filter(d => d.warranty_type === 'ours').length };

  return (
    <>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={8}><Card style={{ borderRadius: 14 }}><Statistic title="产品总数" value={stats.total} prefix={<SafetyOutlined />} /></Card></Col>
        <Col span={8}><Card style={{ borderRadius: 14 }}><Statistic title="厂家质保" value={stats.hasMfr} styles={{ content: { color: '#1677ff' } }} /></Card></Col>
        <Col span={8}><Card style={{ borderRadius: 14 }}><Statistic title="我方质保(含默认)" value={stats.hasOurs} styles={{ content: { color: '#34c759' } }} /></Card></Col>
      </Row>

      <Card title={
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditItem(null); form.resetFields(); setModalOpen(true); }}>新增质保</Button>
          <Button icon={<SettingOutlined />} onClick={() => { batchForm.resetFields(); setBatchModalOpen(true); }}>按分类批量设置</Button>
        </Space>
      }
        extra={<span>共 {data.length} 个产品</span>}>
        <Table dataSource={data} columns={columns} rowKey="key" loading={loading} scroll={{ x: 1000 }}
          pagination={{ pageSize: 20, showSizeChanger: true, showTotal: t => `共 ${t} 条` }} />
      </Card>

      {/* 单个新增/编辑 */}
      <Modal title={editItem ? '编辑质保' : '新增质保'} open={modalOpen} onOk={handleSubmit} onCancel={() => { setModalOpen(false); form.resetFields(); setEditItem(null); }} destroyOnHidden>
        <Form form={form} layout="vertical">
          <Form.Item name="product_id" label="产品" rules={[{ required: true }]}>
            <Select showSearch placeholder="搜索产品" disabled={!!editItem}
              options={data.map(p => ({ label: `${p.product_name} (${p.model || '-'})`, value: p.product_id }))}
              filterOption={(input, option) => (option?.label || '').includes(input)} />
          </Form.Item>
          <Form.Item name="warranty_type" label="质保类型" rules={[{ required: true }]}><Select options={WARRANTY_SOURCES} /></Form.Item>
          <Form.Item name="warranty_period_months" label="质保月数"><InputNumber min={1} max={360} /></Form.Item>
          <Form.Item name="warranty_category" label="我方质保分类"><Select options={WARRANTY_CATEGORIES} allowClear placeholder="厂家质保可不填" /></Form.Item>
          <Form.Item name="supplier_id" label="供货供应商"><Select showSearch options={suppliers} allowClear placeholder="选择供货供应商" /></Form.Item>
        </Form>
      </Modal>

      {/* 批量按分类设置我方质保 */}
      <Modal title="按分类批量设置我方质保" open={batchModalOpen} onOk={handleBatchSet} onCancel={() => { setBatchModalOpen(false); batchForm.resetFields(); }} destroyOnHidden>
        <Form form={batchForm} layout="vertical">
          <Form.Item name="category_name" label="产品分类" rules={[{ required: true, message: '选择分类' }]}>
            <Select options={categories} placeholder="选择要批量设置的产品分类" />
          </Form.Item>
          <Form.Item name="warranty_period_months" label="质保月数" rules={[{ required: true, message: '输入月数' }]}>
            <InputNumber min={1} max={360} style={{ width: '100%' }} placeholder="如 24" />
          </Form.Item>
          <Form.Item name="warranty_category" label="我方质保分类" rules={[{ required: true, message: '选择分类' }]}>
            <Select options={WARRANTY_CATEGORIES} placeholder="灯具/智能硬件/窗帘电机等" />
          </Form.Item>
          <Form.Item name="supplier_id" label="供货供应商"><Select showSearch options={suppliers} allowClear placeholder="可选填" /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}

function ProjectWarrantyTab() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    request.get('/projects', { params: { pageSize: 9999 } }).then(res => setProjects((res.data?.list || []).map(p => ({ label: p.name, value: p.id })))).catch(() => {});
  }, []);

  const loadWarranty = async (projectId) => {
    setSelectedProject(projectId);
    if (!projectId) { setData([]); return; }
    setLoading(true);
    try { const res = await request.get(`/product-warranties/project/${projectId}`); setData(res.data || []); } catch { setData([]); }
    setLoading(false);
  };

  const columns = [
    { title: '产品', dataIndex: 'product_name', key: 'product_name', className: 'col-left' },
    { title: '型号', dataIndex: 'model', key: 'model', width: 120 },
    { title: '厂家质保月数', dataIndex: 'warranty_months', key: 'warranty_months', width: 110,
      render: v => v ? `${v}个月` : <span style={{ color: '#86868b' }}>—</span> },
    { title: '我方质保分类', dataIndex: 'warranty_category', key: 'warranty_category', width: 110, render: v => v ? <Tag color="purple">{v}</Tag> : '-' },
    { title: '有效质保', key: 'effective_warranty', width: 100,
      render: (_, r) => {
        // 厂家优先，否则我方
        const hasManufacturer = r.warranties?.some?.(w => w.warranty_type === 'manufacturer');
        return hasManufacturer ? <Tag color="blue">厂家质保</Tag> : <Tag color="green">我方质保</Tag>;
      }},
    { title: '我方质保到期', dataIndex: 'our_warranty_expiry', key: 'our_warranty_expiry', width: 120, render: v => {
      if (!v) return '-';
      const d = dayjs(v);
      return <Tag color={d.isBefore(dayjs()) ? 'red' : 'green'}>{d.format('YYYY-MM-DD')}</Tag>;
    }},
    { title: '供货供应商', key: 'supplier', width: 140,
      render: (_, r) => {
        // 默认取项目采购单中的供应商，其次取质保记录中的
        const name = r.default_supplier_name || r.warranties?.find?.(w => w.supplier_name)?.supplier_name;
        return name ? <Tag color="blue">{name}</Tag> : <span style={{ color: '#86868b' }}>未关联</span>;
      }},
    { title: '状态', key: 'status', width: 80, render: (_, r) => {
      const expired = r.our_warranty_expiry && dayjs(r.our_warranty_expiry).isBefore(dayjs());
      return expired ? <Tag color="red">已过期</Tag> : <Tag color="green">有效</Tag>;
    }},
  ];

  return (
    <Card>
      <Space style={{ marginBottom: 16 }}><span>选择项目：</span>
        <Select showSearch placeholder="选择项目查看质保状态" options={projects} value={selectedProject} onChange={loadWarranty} style={{ width: 300 }} allowClear filterOption={(input, option) => (option?.label || '').includes(input)} />
      </Space>
      <Table dataSource={data} columns={columns} rowKey="product_id" loading={loading} pagination={{ pageSize: 20, showTotal: t => `共 ${t} 台设备` }} />
    </Card>
  );
}

export default function WarrantyManage() {
  return (
    <Tabs items={[
      { key: 'product', label: '产品质保档案', children: <ProductWarrantyTab /> },
      { key: 'project', label: '项目质保状态', children: <ProjectWarrantyTab /> },
    ]} />
  );
}
