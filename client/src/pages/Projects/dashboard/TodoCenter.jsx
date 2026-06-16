import { useState, useEffect, useCallback } from 'react';
import { Card, Segmented, Tabs, Button, Tag, Typography, Modal, Form, Input, Select, DatePicker, Empty, message, List, Space, Popconfirm } from 'antd';
import { PlusOutlined, CheckCircleOutlined, CloseOutlined } from '@ant-design/icons';
import request from '../../../utils/request';
import dayjs from 'dayjs';

const { Text } = Typography;
const CATEGORIES = ['施工', '审批', '巡检', '验收', '提醒', '其他'];
const CATEGORY_COLORS = { '施工': 'blue', '审批': 'orange', '巡检': 'purple', '验收': 'green', '提醒': 'gold', '其他': 'default' };

export default function TodoCenter({ projects }) {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState('category');
  const [activeCat, setActiveCat] = useState('施工');
  const [modalOpen, setModalOpen] = useState(false);
  const [form] = Form.useForm();

  const fetchTodos = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get('/project-todos', { params: { status: 'pending' } });
      setTodos(res.data?.list || []);
    } catch { message.error('加载待办失败'); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchTodos(); }, [fetchTodos]);

  const handleCreate = async () => {
    try {
      const values = await form.validateFields();
      await request.post('/project-todos', values);
      message.success('待办创建成功');
      setModalOpen(false);
      form.resetFields();
      fetchTodos();
    } catch { /* validation failed */ }
  };

  const handleDone = async (id) => {
    try { await request.put(`/project-todos/${id}`, { status: 'done' }); fetchTodos(); } catch { message.error('操作失败'); }
  };

  const handleCancel = async (id) => {
    try { await request.put(`/project-todos/${id}`, { status: 'cancelled' }); fetchTodos(); } catch { message.error('操作失败'); }
  };

  const getFilteredTodos = () => {
    if (viewMode === 'category') return todos.filter(t => t.category === activeCat);
    const now = dayjs();
    const filters = {
      'today': t => t.due_date && dayjs(t.due_date).isSame(now, 'day'),
      'week': t => t.due_date && dayjs(t.due_date).isAfter(now) && dayjs(t.due_date).isBefore(now.add(7, 'day')),
      'month': t => t.due_date && dayjs(t.due_date).isAfter(now) && dayjs(t.due_date).isBefore(now.add(30, 'day')),
      'overdue': t => t.due_date && dayjs(t.due_date).isBefore(now, 'day'),
    };
    return todos.filter(filters[activeCat] || (() => true));
  };

  const displayList = getFilteredTodos();

  return (
    <>
      <Card size="small" title="待办中心" data-dev="驾驶舱 > 待办中心 | dashboard:todos"
        extra={
          <Space>
            <Segmented size="small" value={viewMode} onChange={v => { setViewMode(v); setActiveCat(v === 'category' ? '施工' : 'today'); }}
              options={[{ label: '按类别', value: 'category' }, { label: '按时间', value: 'time' }]} />
            <Button size="small" type="primary" icon={<PlusOutlined />} data-dev="待办中心 > 新建 | todo:add"
              onClick={() => { form.resetFields(); setModalOpen(true); }}>新建待办</Button>
          </Space>
        }
      >
        {viewMode === 'category' ? (
          <Tabs activeKey={activeCat} onChange={setActiveCat} size="small" items={CATEGORIES.map(c => ({ key: c, label: `${c} (${todos.filter(t => t.category === c).length})` }))} />
        ) : (
          <Tabs activeKey={activeCat} onChange={setActiveCat} size="small" items={[
            { key: 'today', label: '今日' }, { key: 'week', label: '本周' }, { key: 'month', label: '本月' }, { key: 'overdue', label: '已逾期' },
          ]} />
        )}

        {displayList.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无待办" /> : (
          <List size="small" loading={loading} dataSource={displayList.slice(0, 10)} renderItem={item => (
            <List.Item actions={[
              <Popconfirm key="done" title="确认完成？" onConfirm={() => handleDone(item.id)}><Button type="text" size="small" icon={<CheckCircleOutlined style={{ color: '#52c41a' }} />} /></Popconfirm>,
              <Popconfirm key="cancel" title="确认取消？" onConfirm={() => handleCancel(item.id)}><Button type="text" size="small" icon={<CloseOutlined style={{ color: '#ff4d4f' }} />} /></Popconfirm>,
            ]} data-dev={`待办 | todo:${item.id}`}>
              <List.Item.Meta
                title={<span>{item.priority === 'high' && <Tag color="red" style={{ marginRight: 4 }}>急</Tag>}{item.title}</span>}
                description={<span><Tag color={CATEGORY_COLORS[item.category]}>{item.category}</Tag> <Text type="secondary">{item.project_name}</Text> {item.due_date && <Text type="secondary"> · {item.due_date}</Text>}</span>}
              />
            </List.Item>
          )} />
        )}
      </Card>

      <Modal title="新建待办" open={modalOpen} onOk={handleCreate} onCancel={() => setModalOpen(false)} data-dev="待办中心 > 新建弹窗 | todo:modal">
        <Form form={form} layout="vertical">
          <Form.Item name="project_id" label="关联项目" rules={[{ required: true }]} data-dev="todo:project_id">
            <Select showSearch placeholder="选择项目" options={projects.map(p => ({ label: p.name, value: p.id }))} optionFilterProp="label" />
          </Form.Item>
          <Form.Item name="title" label="标题" rules={[{ required: true }]} data-dev="todo:title"><Input placeholder="待办事项标题" /></Form.Item>
          <Form.Item name="category" label="类别" initialValue="施工" data-dev="todo:category"><Select options={CATEGORIES.map(c => ({ label: c, value: c }))} /></Form.Item>
          <Form.Item name="priority" label="优先级" initialValue="normal" data-dev="todo:priority"><Select options={[{ label: '高', value: 'high' }, { label: '普通', value: 'normal' }, { label: '低', value: 'low' }]} /></Form.Item>
          <Form.Item name="due_date" label="到期日" data-dev="todo:due_date"><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="remark" label="备注" data-dev="todo:remark"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}
