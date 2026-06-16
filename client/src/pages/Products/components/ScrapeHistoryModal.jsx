import React, { useState, useEffect, useCallback } from 'react';
import { Modal, Table, Button, Popconfirm, Tag, message } from 'antd';
import { EyeOutlined, DeleteOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import request from '../../../utils/request';

const PLATFORM_COLORS = { taobao: '#ff5000', tmall: '#ff0036', jd: '#e4393c' };

export default function ScrapeHistoryModal({ open, onClose }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const navigate = useNavigate();

  const fetchData = useCallback(async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const res = await request.get('/products/scrape/history', { params: { page, pageSize } });
      const d = (res.data || res);
      setData(d.list || []);
      setPagination(p => ({ ...p, current: page, pageSize, total: d.total || 0 }));
    } catch { message.error('加载失败'); }
    setLoading(false);
  }, []);

  useEffect(() => { if (open) fetchData(); }, [open, fetchData]);

  const handleDelete = async (id) => {
    try {
      await request.delete(`/products/scrape/history/${id}`);
      message.success('已删除');
      fetchData(pagination.current, pagination.pageSize);
    } catch { message.error('删除失败'); }
  };

  const columns = [
    {
      title: '商品名称', dataIndex: 'product_name', key: 'name',
      render: (text, r) => text || <span style={{ color: '#bbb' }}>未知</span>,
    },
    {
      title: '平台', dataIndex: 'platform', key: 'platform', width: 80, align: 'center',
      render: (p) => <Tag color={PLATFORM_COLORS[p] || '#888'}>{p || '-'}</Tag>,
    },
    {
      title: '链接', dataIndex: 'url', key: 'url', ellipsis: true,
      render: (u) => <a href={u} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: '#86868b' }}>{u}</a>,
    },
    {
      title: '日期', dataIndex: 'created_at', key: 'date', width: 150,
      render: (t) => t ? new Date(t).toLocaleString('zh-CN') : '-',
    },
    {
      title: '操作', key: 'actions', width: 120, align: 'center',
      render: (_, r) => (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          {r.status === 'done' && (
            <Button type="link" size="small" icon={<EyeOutlined />}
              onClick={() => {
                try {
                  const result = JSON.parse(r.result || '{}');
                  navigate('/products/form', { state: { scrapeResult: result } });
                  onClose();
                } catch { message.error('数据解析失败'); }
              }}
            >查看</Button>
          )}
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <Modal title="抓取历史" open={open} onCancel={onClose} width={800} footer={null} destroyOnHidden>
      <Table
        dataSource={data} columns={columns} rowKey="id" loading={loading} size="small"
        pagination={{
          ...pagination, showSizeChanger: true, showTotal: t => `共 ${t} 条`,
          onChange: (p, ps) => fetchData(p, ps),
        }}
      />
    </Modal>
  );
}
