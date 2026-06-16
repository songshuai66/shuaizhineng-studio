import { useState, useEffect } from 'react';
import { Modal, Form, Input, Select, Row, Col, message } from 'antd';
import request from '../../../utils/request';
import { useBusinessLineOptions } from '../../../hooks/useBusinessLine';
import { generateDesignTitle } from '../../../utils/designTitle';

const PLAN_STATUS_OPTIONS = [
  { label: '草稿', value: 'draft' },
  { label: '已提交', value: 'submitted' },
  { label: '已审批', value: 'approved' },
  { label: '已拒绝', value: 'rejected' },
];

const MyPlansFormModal = ({ editingId, modalVisible, form, handleModalOk, setModalVisible }) => {
  const { options: businessLineOptions } = useBusinessLineOptions();
  const [customers, setCustomers] = useState([]);

  useEffect(() => {
    if (modalVisible) {
      request.get('/customers', { params: { limit: 200, mine: 'true' } }).then(res => {
        const list = res.data?.list || (Array.isArray(res.data) ? res.data : []);
        setCustomers(list);
      }).catch(() => {});
    }
  }, [modalVisible]);

  return (
    <Modal
      title={editingId ? '编辑方案' : '新增方案'}
      open={modalVisible}
      onOk={handleModalOk}
      onCancel={() => setModalVisible(false)}
      width={700}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" onValuesChange={async (changed) => {
        const cid = changed.customer_id;
        if (cid != null) {
          try {
            const res = await request.get(`/customers/${cid}`);
            const c = res.data;
            if (c) {
              const extData = (typeof c.ext_data === 'string' ? JSON.parse(c.ext_data || '{}') : c.ext_data) || {};
              const enriched = { ...c, ext_data: extData };
              const autoTitle = generateDesignTitle(enriched, 'quote');
              form.setFieldsValue({
                customer_name: c.name || '',
                customer_phone: c.phone || '',
                project_address: c.address || extData.address || '',
                house_number: c.house_number || extData.house_number || '',
                house_area: extData.house_area || c.house_area || '',
                title: autoTitle,
              });
            }
          } catch { message.error('获取客户信息失败'); }
        }
      }}>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="customer_id" label="关联客户" data-dev="方案列表 > 弹窗 > 关联客户 | customer_id">
              <Select showSearch placeholder="搜索并选择客户（自动填充下方信息）" allowClear
                filterOption={(input, option) => (option?.label ?? '').includes(input)}
                options={customers.map(c => ({ label: `${c.name} ${c.phone || ''}`, value: c.id }))} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="title" label="方案名称" rules={[{ required: true, message: '请输入方案名称' }]}>
              <Input placeholder="请输入方案名称" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="customer_name" label="客户姓名">
              <Input placeholder="自动填充/手动输入" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="customer_phone" label="客户电话">
              <Input placeholder="自动填充/手动输入" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="project_address" label="项目地址">
              <Input placeholder="自动填充/手动输入" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="house_number" label="户号">
              <Input placeholder="自动填充/手动输入" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="house_area" label="房屋面积(㎡)">
              <Input placeholder="自动填充/手动输入" type="number" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="status" label="方案状态" initialValue="draft">
              <Select placeholder="请选择状态" options={PLAN_STATUS_OPTIONS} allowClear />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="business_line" label="业务线" initialValue="智能整装">
              <Select placeholder="请选择业务线" allowClear options={businessLineOptions} />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="description" label="方案说明">
          <Input.TextArea placeholder="请输入方案说明" rows={4} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default MyPlansFormModal;
