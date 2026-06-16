import { useState, useEffect } from 'react';
import { Card, Form, Input, Select, InputNumber, Button, Radio, Space, Row, Col, message, Divider, Modal, Table } from 'antd';
import { SaveOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import request from '../../utils/request';
import { QUOTE_MODES, QUOTE_STATUS } from './constants';
import useRenovationForm from './hooks/useRenovationForm';
import useRoomData from './hooks/useRoomData';
import QuoteItemsTable from './components/QuoteItemsTable';
import PackageSelector from './components/PackageSelector';
import UpgradeSelector from './components/UpgradeSelector';
import RoomPanel from './components/RoomPanel';
import QuoteSummaryCard from './components/QuoteSummaryCard';

export default function RenovationQuoteForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = id && id !== 'new';
  const form = useRenovationForm({});
  const roomHook = useRoomData();
  const [basicForm] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);

  // 套餐模式状态
  const [packagePrice, setPackagePrice] = useState(0);
  const [selectedUpgrades, setSelectedUpgrades] = useState([]);
  const [upgradeSurcharge, setUpgradeSurcharge] = useState(0);

  // 模板选择弹窗
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [templateLoading, setTemplateLoading] = useState(false);

  useEffect(() => {
    request.get('/customers', { params: { pageSize: 1000 } }).then(res => setCustomers(res.data?.list || []));
    request.get('/projects', { params: { pageSize: 1000 } }).then(res => setProjects(res.data?.list || []));
    if (isEdit) {
      setLoading(true);
      request.get(`/renovation-quotes/${id}`).then(res => {
        const d = res.data;
        basicForm.setFieldsValue({ project_id: d.project_id, customer_id: d.customer_id, name: d.name, status: d.status, remark: d.remark, area: d.area });
        form.resetForm({ mode: d.mode, area: d.area || 0, package_id: d.package_id, items: d.items || [], fees: d.fees || [] });
        roomHook.resetRooms(d.rooms || []);
      }).finally(() => setLoading(false));
    }
  }, []);

  const handleSave = async () => {
    try {
      const basic = await basicForm.validateFields();
      const formData = form.getFormData();
      const totalAmount = form.mode === '套餐'
        ? packagePrice + upgradeSurcharge + form.calcTotal()
        : formData.total_amount;
      const data = { ...basic, ...formData, total_amount: totalAmount, rooms: roomHook.rooms };
      setSaving(true);
      if (isEdit) { await request.put(`/renovation-quotes/${id}`, data); }
      else { await request.post('/renovation-quotes', data); }
      message.success('保存成功');
      navigate('/renovation/quotes');
    } catch (e) { if (e?.message) message.error(e.message); }
    finally { setSaving(false); }
  };

  useEffect(() => {
    if (form.mode === '套餐' && form.packageId) {
      request.get(`/renovation-packages/${form.packageId}`).then(res => {
        const data = res.data || {};
        setPackagePrice((data.price_per_sqm || 0) * form.area);
        if (data.template_items && data.template_items.length > 0) {
          form.loadTemplateItems(data.template_items);
        }
      }).catch(() => setPackagePrice(0));
    } else { setPackagePrice(0); setSelectedUpgrades([]); setUpgradeSurcharge(0); }
  }, [form.mode, form.packageId, form.area]);

  const handleUpgradeChange = async (upgradeIds) => {
    setSelectedUpgrades(upgradeIds);
    if (!form.packageId) return;
    try {
      const res = await request.get(`/renovation-packages/${form.packageId}`);
      const upgrades = res.data?.upgrades || [];
      const surcharge = upgrades
        .filter(u => upgradeIds.includes(u.id))
        .reduce((sum, u) => sum + (u.material_surcharge || 0) + (u.labor_surcharge || 0), 0);
      setUpgradeSurcharge(surcharge * form.area);
    } catch { setUpgradeSurcharge(0); }
  };

  const openTemplateModal = async () => {
    setTemplateLoading(true);
    try {
      const res = await request.get('/renovation-templates', { params: { pageSize: 500 } });
      setTemplates(res.data?.list || []);
    } catch { message.error('加载模板失败'); }
    finally { setTemplateLoading(false); }
    setTemplateModalOpen(true);
  };

  const selectTemplate = (tpl) => {
    form.addItemFromTemplate(tpl);
    message.success(`已添加：${tpl.name}`);
    setTemplateModalOpen(false);
  };

  const templateColumns = [
    { title: '名称', dataIndex: 'name' },
    { title: '分类', dataIndex: 'category', width: 100, render: v => v || '-' },
    { title: '单位', dataIndex: 'unit', width: 60 },
    { title: '规格数', key: 'specs', width: 70, render: (_, r) => (r.specs?.length || 0) },
    { title: '操作', key: 'action', width: 80, render: (_, r) => (
      <Button type="link" size="small" onClick={() => selectTemplate(r)}>选用</Button>
    )},
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/renovation/quotes')}>返回</Button>
        <Button type="primary" icon={<SaveOutlined />} onClick={handleSave} loading={saving} data-dev="装修 > 报价表单 > 保存 | save">
          {isEdit ? '更新报价单' : '创建报价单'}
        </Button>
      </Space>

      {/* 基本信息 — 全宽 */}
      <Card title="基本信息" style={{ borderRadius: 14, marginBottom: 16 }}>
        <Form form={basicForm} layout="vertical">
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="name" label="报价名称" rules={[{ required: true, message: '请输入报价名称' }]}>
                <Input placeholder="如：XXX小区3栋装修报价" data-dev="装修 > 报价表单 > 字段 > 名称 | name" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item label="报价模式">
                <Radio.Group value={form.mode} onChange={e => form.setMode(e.target.value)} data-dev="装修 > 报价表单 > 选择 > 模式 | mode">
                  {QUOTE_MODES.map(m => <Radio.Button key={m} value={m}>{m}</Radio.Button>)}
                </Radio.Group>
              </Form.Item>
            </Col>
            <Col span={5}>
              <Form.Item name="area" label="面积（㎡）">
                <InputNumber min={0} style={{ width: '100%' }} value={form.area} onChange={v => form.setArea(v || 0)} data-dev="装修 > 报价表单 > 字段 > 面积 | area" />
              </Form.Item>
            </Col>
            <Col span={5}>
              <Form.Item name="status" label="状态" initialValue="草稿">
                <Select options={QUOTE_STATUS.map(s => ({ label: s, value: s }))} data-dev="装修 > 报价表单 > 选择 > 状态 | status" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="customer_id" label="客户">
                <Select showSearch placeholder="选择客户" optionFilterProp="label" allowClear
                  options={customers.map(c => ({ label: c.name, value: c.id }))} data-dev="装修 > 报价表单 > 选择 > 客户 | customer" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="project_id" label="关联项目">
                <Select showSearch allowClear placeholder="选择项目" optionFilterProp="label"
                  options={projects.map(p => ({ label: p.name, value: p.id }))} data-dev="装修 > 报价表单 > 选择 > 项目 | project" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="remark" label="备注"><Input.TextArea rows={1} data-dev="装修 > 报价表单 > 字段 > 备注 | remark" /></Form.Item>
            </Col>
          </Row>
        </Form>
      </Card>

      {/* 套餐模式 */}
      {form.mode === '套餐' && (
        <>
          <Card title="选择套餐" style={{ borderRadius: 14, marginBottom: 16 }}>
            <PackageSelector value={form.packageId} onChange={form.setPackageId} />
          </Card>
          <UpgradeSelector packageId={form.packageId} value={selectedUpgrades} onChange={handleUpgradeChange} />
        </>
      )}

      {/* 房间面板 + 费用项 — 半包/全包左右分 */}
      {form.mode !== '套餐' && (
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={16}>
            <RoomPanel rooms={roomHook.rooms} onAdd={roomHook.addRoom}
              onRemove={roomHook.removeRoom} onUpdate={roomHook.updateRoom}
              totalArea={roomHook.getTotalArea()} />
          </Col>
          <Col span={8}>
            <Card title="费用项" style={{ borderRadius: 14 }}>
              {form.fees.map((f, i) => (
                <Row gutter={8} key={i} style={{ marginBottom: 8 }}>
                  <Col span={8}><Input size="small" placeholder="费用名" value={f.fee_name} onChange={e => form.updateFee(i, 'fee_name', e.target.value)} /></Col>
                  <Col span={8}>
                    <Select size="small" value={f.fee_type} onChange={v => form.updateFee(i, 'fee_type', v)}
                      options={[{ label: '固定', value: 'fixed' }, { label: '比例%', value: 'percent' }]} style={{ width: '100%' }} />
                  </Col>
                  <Col span={8}><InputNumber size="small" value={f.fee_value} min={0} onChange={v => form.updateFee(i, 'fee_value', v)} style={{ width: '100%' }} /></Col>
                </Row>
              ))}
              <Button type="dashed" block onClick={() => form.addFee()} data-dev="装修 > 报价表单 > 费用 > 添加 | add-fee">+ 添加费用项</Button>
            </Card>
          </Col>
        </Row>
      )}

      {/* 套餐模式：费用项 + 汇总 */}
      {form.mode === '套餐' && (
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={16}>
            <Card title="费用项" style={{ borderRadius: 14 }}>
              {form.fees.map((f, i) => (
                <Row gutter={8} key={i} style={{ marginBottom: 8 }}>
                  <Col span={8}><Input size="small" placeholder="费用名" value={f.fee_name} onChange={e => form.updateFee(i, 'fee_name', e.target.value)} /></Col>
                  <Col span={8}>
                    <Select size="small" value={f.fee_type} onChange={v => form.updateFee(i, 'fee_type', v)}
                      options={[{ label: '固定', value: 'fixed' }, { label: '比例%', value: 'percent' }]} style={{ width: '100%' }} />
                  </Col>
                  <Col span={8}><InputNumber size="small" value={f.fee_value} min={0} onChange={v => form.updateFee(i, 'fee_value', v)} style={{ width: '100%' }} /></Col>
                </Row>
              ))}
              <Button type="dashed" block onClick={() => form.addFee()} data-dev="装修 > 报价表单 > 费用 > 添加 | add-fee">+ 添加费用项</Button>
            </Card>
          </Col>
          <Col span={8}>
            <QuoteSummaryCard
              subtotal={form.calcSubtotal()} cost={form.calcCost()}
              fees={form.fees} mode={form.mode}
              packagePrice={packagePrice} upgradeSurcharge={upgradeSurcharge} />
          </Col>
        </Row>
      )}

      {/* 施工清单 — 全宽 */}
      {(form.mode === '半包' || form.mode === '全包') && (
        <Card title={form.mode === '全包' ? '施工清单 + 主材清单' : '施工清单'}
          extra={
            <Button size="small" onClick={openTemplateModal} data-dev="装修 > 报价表单 > 从模板添加 | add-from-template">
              从模板添加
            </Button>
          }
          style={{ borderRadius: 14, marginBottom: 16 }}>
          <QuoteItemsTable
            items={form.items.filter(i => !i.is_material)}
            onAdd={() => form.addItem()}
            onRemove={(itemId) => form.removeItem(itemId)}
            onUpdate={(itemId, field, value) => form.updateItem(itemId, field, value)}
            rooms={roomHook.rooms}
            showMaterialCol={true}
          />
          {form.mode === '全包' && (
            <>
              <Divider>主材清单</Divider>
              <QuoteItemsTable
                items={form.items.filter(i => i.is_material)}
                onAdd={() => form.addMaterialItem()}
                onRemove={(itemId) => form.removeItem(itemId)}
                onUpdate={(itemId, field, value) => form.updateItem(itemId, field, value)}
                rooms={roomHook.rooms}
              />
            </>
          )}
        </Card>
      )}

      {/* 半包/全包模式：报价汇总 — 全宽 */}
      {form.mode !== '套餐' && (
        <QuoteSummaryCard
          subtotal={form.calcSubtotal()} cost={form.calcCost()}
          fees={form.fees} mode={form.mode}
          packagePrice={packagePrice} upgradeSurcharge={upgradeSurcharge} />
      )}

      {/* 模板选择弹窗 */}
      <Modal title="选择施工模板" open={templateModalOpen} onCancel={() => setTemplateModalOpen(false)} width={700} footer={null}>
        <Table dataSource={templates} columns={templateColumns} rowKey="id" loading={templateLoading}
          size="small" pagination={false}
          expandable={{
            expandedRowRender: (r) => (
              <Table dataSource={r.specs || []} rowKey="id" pagination={false} size="small"
                columns={[
                  { title: '规格', dataIndex: 'spec_name', align: 'center' },
                  { title: '对外单价', dataIndex: 'sale_price', align: 'center', render: v => `¥${Number(v || 0).toLocaleString()}` },
                  { title: '成本单价', dataIndex: 'cost_price', align: 'center', render: v => `¥${Number(v || 0).toLocaleString()}` },
                ]} />
            ),
            rowExpandable: (r) => (r.specs?.length || 0) > 0,
          }} />
      </Modal>
    </div>
  );
}
