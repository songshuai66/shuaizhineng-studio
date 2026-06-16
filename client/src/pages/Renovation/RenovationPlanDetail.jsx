import { useState, useEffect, useMemo } from 'react';
import { Card, Table, Button, Space, Tag, message, Popconfirm, Tooltip } from 'antd';
import { ArrowLeftOutlined, DeleteOutlined, DownloadOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import request from '../../utils/request';
import DrawingUpload from './components/DrawingUpload';
import { DRAWING_TYPES } from './constants';

export default function RenovationPlanDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchPlan = async () => {
    setLoading(true);
    try {
      const res = await request.get(`/renovation-plans/${id}`);
      setPlan(res.data);
    } catch (e) { message.error('加载方案失败'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchPlan(); }, [id]);

  const handleDeleteDrawing = async (drawingId) => {
    try {
      await request.delete(`/renovation-plans/${id}/drawings/${drawingId}`);
      message.success('删除成功'); fetchPlan();
    } catch (e) { message.error('删除失败'); }
  };

  const columns = useMemo(() => [
    { title: '图纸类型', dataIndex: 'drawing_type', width: 120, align: 'center',
      render: v => <Tag color={v === '平面布局图' ? 'blue' : v === '设计方案' ? 'green' : 'orange'}>{v}</Tag> },
    { title: '文件名', dataIndex: 'file_name', className: 'col-left' },
    { title: '大小', dataIndex: 'file_size', width: 80, align: 'center',
      render: v => v ? `${(v / 1024).toFixed(1)}KB` : '-' },
    { title: '上传时间', dataIndex: 'uploaded_at', width: 150, align: 'center' },
    { title: '操作', key: 'action', width: 120, fixed: 'right', align: 'center',
      render: (_, r) => (
        <Space size={2}>
          <Tooltip title="下载">
            <Button type="text" size="small" icon={<DownloadOutlined />}
              onClick={() => window.open(`/api/renovation-plans/${id}/drawings/${r.id}/download`, '_blank')}
              data-dev="装修 > 方案 > 操作 > 下载 | download" />
          </Tooltip>
          <Popconfirm title="确定删除？" onConfirm={() => handleDeleteDrawing(r.id)}>
            <Tooltip title="删除">
              <Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev="装修 > 方案 > 操作 > 删除图纸 | delete-drawing" />
            </Tooltip>
          </Popconfirm>
        </Space>
      )},
  ], [id]);

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/renovation/plans')}>返回</Button>
      </Space>

      {plan && (
        <Card title={`${plan.project_name || '未关联项目'} — 装修方案`}
          extra={<DrawingUpload planId={plan.id} onSuccess={fetchPlan} />}
          style={{ borderRadius: 14 }}>
          <Table dataSource={plan.drawings || []} columns={columns} rowKey="id" loading={loading}
            pagination={false} size="small"
            locale={{ emptyText: '暂无图纸，请使用上方按钮上传' }} />
        </Card>
      )}
    </div>
  );
}
