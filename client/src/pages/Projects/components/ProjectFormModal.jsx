import { Modal, Form, Input, InputNumber, Select, DatePicker, Row, Col, Typography, message } from 'antd';
import { TeamOutlined, DollarOutlined, InfoCircleOutlined, ProfileOutlined } from '@ant-design/icons';
import request from '../../../utils/request';

const { Text } = Typography;

export default function ProjectFormModal({ open, editItem, form, customers, users, configMap, statuses, onOk, onCancel }) {
  return (
    <Modal
      title={editItem ? '编辑项目' : '新建项目'}
      open={open}
      onOk={onOk}
      onCancel={onCancel}
      width={760}
      destroyOnHidden
      style={{ top: 30 }}
    >
      <Form form={form} layout="vertical" onValuesChange={async (changed) => {
        const cid = changed.customer_id;
        if (cid != null && !editItem) {
          try {
            const res = await request.get(`/customers/${cid}`);
            const c = res.data;
            if (c) {
              const extData = (typeof c.ext_data === 'string' ? JSON.parse(c.ext_data || '{}') : c.ext_data) || {};
              const bl = c.business_line || '智能整装';
              const community = c.community || extData.community || '';
              const house = c.house_number || extData.house_number || '';
              const pn = [community, house, bl].filter(Boolean).join(' ');
              form.setFieldsValue({ business_line: bl, name: pn, address: c.address || extData.address || '', _cust_name: c.name || '', _cust_phone: c.phone || '', _cust_community: community, _cust_house: house, _cust_style: c.decoration_style || extData.decoration_style || '', _cust_area: c.house_area || extData.house_area || '' });
            }
          } catch (e) { message.error('获取客户信息失败'); }
        }
      }}>
        {/* 人员信息 */}
        <div style={{ background: '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0', padding: '10px 14px 2px', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid #f0f0f0' }}>
            <div style={{ width: 4, height: 18, borderRadius: 2, background: '#FF9500' }} />
            <TeamOutlined style={{ color: '#FF9500', fontSize: 16 }} />
            <Text strong style={{ fontSize: 14 }}>人员信息</Text>
            <Form.Item name="customer_id" rules={[{ required: true, message: '请选择客户' }]} style={{ margin: 0, marginLeft: 16, flex: 1, maxWidth: 320 }} data-dev="项目列表 > 新增/编辑 > 人员信息 > 客户 | customer_id">
              <Select showSearch optionFilterProp="label" placeholder="关联客户（选择后自动填充下方信息）" allowClear size="small" options={customers.map(c => ({ label: `${c.name} ${c.phone || ''}`, value: c.id }))} />
            </Form.Item>
          </div>
          <Row gutter={16}>
            <Col span={6}><Form.Item name="_cust_name" label="客户姓名"><Input placeholder="自动填充/手动输入" /></Form.Item></Col>
            <Col span={6}><Form.Item name="_cust_phone" label="电话"><Input placeholder="自动填充/手动输入" /></Form.Item></Col>
            <Col span={6}><Form.Item name="_cust_community" label="小区"><Input placeholder="自动填充/手动输入" /></Form.Item></Col>
            <Col span={6}><Form.Item name="_cust_house" label="户号"><Input placeholder="自动填充/手动输入" /></Form.Item></Col>
          </Row>
        </div>

        {/* 项目基础信息 */}
        <div style={{ background: '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0', padding: '10px 14px 2px', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid #f0f0f0' }}>
            <div style={{ width: 4, height: 18, borderRadius: 2, background: '#007AFF' }} />
            <InfoCircleOutlined style={{ color: '#007AFF', fontSize: 16 }} />
            <Text strong style={{ fontSize: 14 }}>项目基础信息</Text>
          </div>
          <Row gutter={16}>
            <Col span={14}><Form.Item name="name" label="项目名称" rules={[{ required: true, message: '请输入项目名称' }]} data-dev="项目列表 > 新增/编辑 > 项目基础信息 > 项目名称 | name"><Input placeholder="选择客户后自动填充" /></Form.Item></Col>
            <Col span={10}><Form.Item name="business_line" label="项目类别" rules={[{ required: true }]} data-dev="项目列表 > 新增/编辑 > 项目基础信息 > 项目类别 | business_line"><Select options={Object.keys(configMap).map(bl => ({ value: bl, label: bl }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="_cust_style" label="装修风格"><Input placeholder="自动填充/手动输入" /></Form.Item></Col>
            <Col span={8}><Form.Item name="_cust_area" label="建筑面积(㎡)"><Input placeholder="自动填充/手动输入" /></Form.Item></Col>
            <Col span={8}><Form.Item name="address" label="项目地址" data-dev="项目列表 > 新增/编辑 > 项目基础信息 > 项目地址 | address"><Input placeholder="默认取客户地址" /></Form.Item></Col>
            <Col span={24}><Form.Item name="description" label="项目描述" data-dev="项目列表 > 新增/编辑 > 项目基础信息 > 项目描述 | description"><Input.TextArea rows={2} placeholder="请输入项目描述" /></Form.Item></Col>
          </Row>
        </div>

        {/* 财务与进度 */}
        <div style={{ background: '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0', padding: '10px 14px 2px', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid #f0f0f0' }}>
            <div style={{ width: 4, height: 18, borderRadius: 2, background: '#34C759' }} />
            <DollarOutlined style={{ color: '#34C759', fontSize: 16 }} />
            <Text strong style={{ fontSize: 14 }}>财务与进度</Text>
          </div>
          <Row gutter={16}>
            <Col span={6}><Form.Item name="contract_price" label="合同金额" data-dev="项目列表 > 新增/编辑 > 财务与进度 > 合同金额 | contract_price"><InputNumber min={0} precision={2} style={{ width: '100%' }} placeholder="0" /></Form.Item></Col>
            <Col span={6}><Form.Item name="start_on" label="开始日期" data-dev="项目列表 > 新增/编辑 > 财务与进度 > 开始日期 | start_on"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={6}><Form.Item name="expected_end_on" label="预计完工" data-dev="项目列表 > 新增/编辑 > 财务与进度 > 预计完工 | expected_end_on"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={6}><Form.Item name="status" label="状态" initialValue="待启动" data-dev="项目列表 > 新增/编辑 > 财务与进度 > 状态 | status"><Select options={statuses.map(s => ({ label: s, value: s }))} /></Form.Item></Col>
          </Row>
        </div>

        {/* 人员分配 */}
        <div style={{ background: '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0', padding: '10px 14px 2px', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid #f0f0f0' }}>
            <div style={{ width: 4, height: 18, borderRadius: 2, background: '#5856D6' }} />
            <ProfileOutlined style={{ color: '#5856D6', fontSize: 16 }} />
            <Text strong style={{ fontSize: 14 }}>人员分配</Text>
          </div>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="manager_id" label="项目经理" data-dev="项目列表 > 新增/编辑 > 人员分配 > 项目经理 | manager_id"><Select allowClear placeholder="选择项目经理" options={users.map(u => ({ label: u.display_name || u.username, value: u.id }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="designer_id" label="设计师" data-dev="项目列表 > 新增/编辑 > 人员分配 > 设计师 | designer_id"><Select allowClear placeholder="选择设计师" options={users.map(u => ({ label: u.display_name || u.username, value: u.id }))} /></Form.Item></Col>
          </Row>
        </div>
      </Form>
    </Modal>
  );
}
