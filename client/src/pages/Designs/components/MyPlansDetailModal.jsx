import { Modal, Button, Row, Col, Tag, Typography } from 'antd';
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

const MyPlansDetailModal = ({ detailVisible, currentRecord, setDetailVisible }) => {
  const navigate = useNavigate();
  return (
    <Modal
      title="方案详情"
      open={detailVisible}
      onCancel={() => setDetailVisible(false)}
      footer={[
        <Button key="close" onClick={() => setDetailVisible(false)}>关闭</Button>,
        <Button key="edit" type="primary" onClick={() => {
          setDetailVisible(false);
          navigate(`/designs/ai-quote/${currentRecord.id}`);
        }}>编辑报价</Button>,
      ]}
      width={700}
    >
      {currentRecord && (
        <div>
          <Row gutter={[16, 12]}>
            <Col span={12}><Text type="secondary">方案名称：</Text><Text strong>{currentRecord.title || '-'}</Text></Col>
            <Col span={12}>
              <Text type="secondary">方案状态：</Text>
              <Tag color={STATUS_COLORS[STATUS_MAP[currentRecord.status] || '草稿']}>
                {STATUS_MAP[currentRecord.status] || '草稿'}
              </Tag>
            </Col>
            <Col span={12}><Text type="secondary">客户姓名：</Text><Text>{currentRecord.customer_name || '-'}</Text></Col>
            <Col span={12}><Text type="secondary">客户电话：</Text><Text>{currentRecord.customer_phone || '-'}</Text></Col>
            <Col span={12}><Text type="secondary">项目地址：</Text><Text>{currentRecord.project_address || '-'}</Text></Col>
            <Col span={12}><Text type="secondary">房屋面积：</Text><Text>{currentRecord.house_area ? `${currentRecord.house_area}㎡` : '-'}</Text></Col>
            <Col span={12}><Text type="secondary">业务线：</Text><Tag color="purple">{currentRecord.business_line || '智能整装'}</Tag></Col>
            <Col span={24}><Text type="secondary">方案说明：</Text><Text>{currentRecord.description || '-'}</Text></Col>
            <Col span={12}><Text type="secondary">创建时间：</Text><Text>{currentRecord.created_at ? dayjs(currentRecord.created_at).format('YYYY-MM-DD HH:mm') : '-'}</Text></Col>
            <Col span={12}><Text type="secondary">更新时间：</Text><Text>{currentRecord.updated_at ? dayjs(currentRecord.updated_at).format('YYYY-MM-DD HH:mm') : '-'}</Text></Col>
          </Row>
        </div>
      )}
    </Modal>
  );
};

export default MyPlansDetailModal;
