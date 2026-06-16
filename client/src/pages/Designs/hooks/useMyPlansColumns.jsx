import { Space, Tag, Tooltip, Typography, Dropdown, Modal } from 'antd';
import { Button } from 'antd';
import {
  FileTextOutlined, EditOutlined, CopyOutlined, ExportOutlined, MoreOutlined, DeleteOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';

const { Text } = Typography;

const STATUS_MAP = {
  draft: '草稿',
  submitted: '已提交',
  approved: '已审批',
  rejected: '已拒绝',
};

const STATUS_COLORS = {
  '草稿': 'default',
  '已提交': 'processing',
  '已审批': 'success',
  '已拒绝': 'error',
};

export const useMyPlansColumns = ({ handleView, handleEdit, handleCopy, handleDelete }) => {
  const navigate = useNavigate();

  const columns = [
    {
      title: '方案编号',
      dataIndex: 'design_no',
      key: 'design_no',
      width: 140,
      align: 'center',
      render: (val) => val ? <Text code style={{ fontSize: 12 }}>{val}</Text> : <Text type="secondary">-</Text>,
    },
    {
      title: '方案名称',
      dataIndex: 'title',
      key: 'title',
      width: 200,
      render: (val, record) => (
        <Space>
          <FileTextOutlined style={{ color: '#007AFF' }} />
          <span
            onClick={() => handleView(record)}
            style={{ color: '#007AFF', cursor: 'pointer', fontWeight: 500 }}
          >{val || '-'}</span>
        </Space>
      ),
    },
    {
      title: '客户信息',
      dataIndex: 'customer_name',
      key: 'customer_name',
      width: 150,
      align: 'center',
      render: (val, record) => (
        <div>
          <div>{val || '-'}</div>
          {record.customer_phone && <Text type="secondary" style={{ fontSize: 12 }}>{record.customer_phone}</Text>}
        </div>
      ),
    },
    {
      title: '项目地址',
      dataIndex: 'project_address',
      key: 'project_address',
      width: 200,
      align: 'center',
      ellipsis: true,
      render: (val) => val || '-',
    },
    {
      title: '业务线',
      dataIndex: 'business_line',
      key: 'business_line',
      width: 110,
      align: 'center',
      render: (val) => val ? <Tag color="purple">{val}</Tag> : '-',
    },
    {
      title: '房屋面积',
      dataIndex: 'house_area',
      key: 'house_area',
      width: 100,
      align: 'center',
      render: (val) => val ? `${val}㎡` : '-',
    },
    {
      title: '方案状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      align: 'center',
      render: (val) => {
        const statusText = STATUS_MAP[val] || val || '草稿';
        return <Tag color={STATUS_COLORS[statusText] || 'default'}>{statusText}</Tag>;
      },
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 150,
      align: 'center',
      render: (val) => val ? dayjs(val).format('YYYY-MM-DD HH:mm') : '-',
    },
    {
      title: '更新时间',
      dataIndex: 'updated_at',
      key: 'updated_at',
      width: 150,
      align: 'center',
      render: (val) => val ? dayjs(val).format('YYYY-MM-DD HH:mm') : '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 160,
      align: 'center',
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <Tooltip title="编辑报价">
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => navigate(`/designs/ai-quote/${record.id}`)} />
          </Tooltip>
          <Tooltip title="方案导出">
            <Button type="text" size="small" icon={<ExportOutlined />} onClick={() => navigate(`/designs/export-preview/${record.id}`)} />
          </Tooltip>
          <Tooltip title="复制">
            <Button type="text" size="small" icon={<CopyOutlined />} onClick={() => handleCopy(record)} />
          </Tooltip>
          <Dropdown
            menu={{
              items: [
                {
                  key: 'edit',
                  icon: <EditOutlined />,
                  label: '编辑方案',
                  onClick: () => handleEdit(record),
                },
                {
                  key: 'delete',
                  icon: <DeleteOutlined />,
                  label: '删除',
                  danger: true,
                  onClick: () => {
                    Modal.confirm({
                      title: '确定删除该方案？',
                      okText: '确定',
                      cancelText: '取消',
                      okButtonProps: { danger: true },
                      onOk: () => handleDelete(record.id),
                    });
                  },
                },
              ],
            }}
            trigger={['click']}
          >
            <Button type="text" size="small" icon={<MoreOutlined />} />
          </Dropdown>
        </Space>
      ),
    },
  ];

  return columns;
};
