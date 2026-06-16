import React, { useState, useEffect, useCallback } from 'react';
import { Table, Button, Space, Input, Select, Tag, message } from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import request from '../../utils/request';
import { CustomerFormModal } from './components/CustomerFormModal';
import { CustomerDetailModal } from './components/CustomerDetailModal';

const CustomerList = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('');

  const fetchData = useCallback(async (page = 1, pageSize = 20) => {
    setLoading(true);
    try {
      const params = { page, pageSize };
      if (search) params.search = search;
      if (level) params.level = level;
      const res = await request.get('/customers', { params });
      const d = res.data || {};
      setData(d.list || []);
      setPagination(prev => ({ ...prev, current: page, pageSize, total: d.total || 0 }));
    } catch (e) {
      message.error('加载客户列表失败');
    } finally {
      setLoading(false);
    }
  }, [search, level]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const columns = [
    { title: '姓名', dataIndex: 'name', key: 'name', align: 'center' },
    { title: '电话', dataIndex: 'phone', key: 'phone', align: 'center' },
    { title: '等级', dataIndex: 'level', key: 'level', align: 'center', render: v => v ? <Tag>{v}</Tag> : '-' },
    { title: '来源', dataIndex: 'source', key: 'source', align: 'center' },
    { title: '状态', dataIndex: 'service_status', key: 'service_status', align: 'center', render: v => v ? <Tag color={v === '已成交' ? 'green' : 'blue'}>{v}</Tag> : <Tag color="blue">跟进中</Tag> },
    { title: '创建时间', dataIndex: 'created_at', key: 'created_at', align: 'center' },
    {
      title: '操作', key: 'actions', align: 'center',
      render: (_, record) => (
        <Space>
          <Button type="link" onClick={() => { setViewingId(record.id); setDetailVisible(true); }}>查看</Button>
          <Button type="link" onClick={() => { setEditingId(record.id); setFormVisible(true); }}>编辑</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Space>
          <Input.Search placeholder="搜索客户" value={search} onChange={e => setSearch(e.target.value)} onSearch={() => fetchData()} style={{ width: 250 }} allowClear />
          <Select placeholder="等级筛选" value={level} onChange={setLevel} allowClear style={{ width: 120 }}>
            <Select.Option value="A">A</Select.Option>
            <Select.Option value="B">B</Select.Option>
            <Select.Option value="C">C</Select.Option>
          </Select>
        </Space>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => fetchData()}>刷新</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingId(null); setFormVisible(true); }}>新增客户</Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        columns={columns}
        dataSource={data}
        loading={loading}
        pagination={{ ...pagination, showSizeChanger: true, showTotal: t => `共 ${t} 条` }}
        onChange={p => fetchData(p.current, p.pageSize)}
      />
      <CustomerFormModal visible={formVisible} customerId={editingId} onClose={() => setFormVisible(false)} onSuccess={() => { setFormVisible(false); fetchData(); }} />
      <CustomerDetailModal visible={detailVisible} customerId={viewingId} onClose={() => setDetailVisible(false)} />
    </div>
  );
};

export default CustomerList;
