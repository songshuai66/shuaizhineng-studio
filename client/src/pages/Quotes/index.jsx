import { useState, useEffect } from 'react';
import {
  Table, Button, Input, Select, Space, Card, Modal, Form,
  message, Popconfirm, Tag, Row, Col, InputNumber, Typography,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, EyeOutlined } from '@ant-design/icons';
import request from '../../utils/request';

const { Text } = Typography;

const STATUS_OPTIONS = [
  { label: '待审核', value: '待审核' },
  { label: '已审核', value: '已审核' },
  { label: '已报价', value: '已报价' },
  { label: '已成交', value: '已成交' },
  { label: '已取消', value: '已取消' },
];

const STATUS_COLOR = {
  待审核: 'warning',
  已审核: 'processing',
  已报价: 'processing',
  已成交: 'success',
  已取消: 'default',
};

const Quotes = () => {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form] = Form.useForm();
  const [projects, setProjects] = useState([]);

  const [detailVisible, setDetailVisible] = useState(false);
  const [detailData, setDetailData] = useState(null);

  useEffect(() => {
    fetchList();
    fetchProjects();
  }, [page, pageSize]);

  const fetchList = async () => {
    try {
      setLoading(true);
      const res = await request.get('/quotes', {
        params: { page, pageSize },
      });
      setList(res.data?.list || []);
      setTotal(res.data?.total || 0);
    } catch (err) {
      message.error('获取报价列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchProjects = async () => {
    try {
      const res = await request.get('/projects/all');
      setProjects(res.data || []);
    } catch (err) {
      // ignore
    }
  };

  const handleSearch = () => { setPage(1); fetchList(); };

  const handleAdd = () => {
    setEditingId(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditingId(record.id);
    form.setFieldsValue(record);
    setModalVisible(true);
  };

  const handleViewDetail = (record) => {
    setDetailData(record);
    setDetailVisible(true);
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`/quotes/${id}`);
      message.success('删除成功');
      fetchList();
    } catch (err) {
      message.error('删除失败');
    }
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      if (editingId) {
        await request.put(`/quotes/${editingId}`, values);
        message.success('更新成功');
      } else {
        await request.post('/quotes', values);
        message.success('新增成功');
      }
      setModalVisible(false);
      fetchList();
    } catch (err) {
      if (err.errorFields) return;
      message.error('操作失败');
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '报价编号', dataIndex: 'quote_number', key: 'quote_number', width: 160 },
    { title: '所属项目', dataIndex: 'project_name', key: 'project_name', width: 150 },
    { title: '客户', dataIndex: 'customer_name', key: 'customer_name', width: 100 },
    {
      title: '总金额', dataIndex: 'total_price', key: 'total_price', width: 110,
      render: (val) => val ? `¥${Number(val).toLocaleString()}` : '-',
    },
    {
      title: '优惠金额', dataIndex: 'discount_amount', key: 'discount_amount', width: 100,
      render: (val) => val ? `¥${Number(val).toLocaleString()}` : '-',
    },
    {
      title: '最终金额', dataIndex: 'final_amount', key: 'final_amount', width: 110,
      render: (val) => val ? <Text strong style={{ color: '#f5222d' }}>¥{Number(val).toLocaleString()}</Text> : '-',
    },
    {
      title: '状态', dataIndex: 'status', key: 'status', width: 90,
      render: (val) => <Tag color={STATUS_COLOR[val] || 'default'}>{val}</Tag>,
    },
    {
      title: '操作', key: 'action', width: 200, fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => handleViewDetail(record)}>详情</Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>编辑</Button>
          <Popconfirm title="确定删除该报价？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" danger size="small" icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Card title="报价管理" extra={
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增报价</Button>
      }>
        <Table
          columns={columns}
          dataSource={list}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1100 }}
          pagination={{
            current: page, pageSize, total,
            showSizeChanger: true, showTotal: (t) => `共 ${t} 条`,
            onChange: (p, ps) => { setPage(p); setPageSize(ps); },
          }}
        />
      </Card>

      {/* Add/Edit Modal */}
      <Modal
        title={editingId ? '编辑报价' : '新增报价'}
        open={modalVisible}
        onOk={handleModalOk}
        onCancel={() => setModalVisible(false)}
        width={600}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="project_id" label="所属项目" rules={[{ required: true, message: '请选择项目' }]}>
                <Select
                  placeholder="请选择项目"
                  showSearch
                  optionFilterProp="label"
                  options={projects.map((p) => ({ label: p.name, value: p.id }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="status" label="状态">
                <Select placeholder="请选择状态" options={STATUS_OPTIONS} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="total_price" label="总金额(元)">
                <InputNumber placeholder="总金额" style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="discount_amount" label="优惠金额(元)">
                <InputNumber placeholder="优惠金额" style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="final_amount" label="最终金额(元)">
                <InputNumber placeholder="最终金额" style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={3} placeholder="请输入备注" />
          </Form.Item>
        </Form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        title="报价详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={600}
      >
        {detailData && (
          <div>
            <Row gutter={[16, 12]}>
              <Col span={12}><Text type="secondary">报价编号：</Text><Text>{detailData.quote_number}</Text></Col>
              <Col span={12}><Text type="secondary">所属项目：</Text><Text>{detailData.project_name}</Text></Col>
              <Col span={12}><Text type="secondary">客户：</Text><Text>{detailData.customer_name}</Text></Col>
              <Col span={12}>
                <Text type="secondary">状态：</Text>
                <Tag color={STATUS_COLOR[detailData.status]}>{detailData.status}</Tag>
              </Col>
              <Col span={12}><Text type="secondary">总金额：</Text><Text>¥{Number(detailData.total_price || 0).toLocaleString()}</Text></Col>
              <Col span={12}><Text type="secondary">优惠金额：</Text><Text>{detailData.discount_amount ? `¥${Number(detailData.discount_amount).toLocaleString()}` : '无'}</Text></Col>
              <Col span={12}><Text type="secondary">最终金额：</Text><Text strong style={{ color: '#f5222d' }}>¥{Number(detailData.final_amount || 0).toLocaleString()}</Text></Col>
            </Row>
            {detailData.remark && (
              <div style={{ marginTop: 16 }}>
                <Text type="secondary">备注：</Text>
                <div style={{ marginTop: 4, padding: 12, background: '#f5f5f5', borderRadius: 4 }}>
                  {detailData.remark}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Quotes;
