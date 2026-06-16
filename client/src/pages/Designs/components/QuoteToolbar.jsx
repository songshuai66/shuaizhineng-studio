import { Button, Space, Typography } from 'antd';
import {
  FileTextOutlined, CloseCircleOutlined, PlusOutlined,
} from '@ant-design/icons';

const { Text } = Typography;

const QuoteToolbar = ({ onSaveAsTemplate, onExit, onNewQuote, prefilledCustomer, onCustomerClick }) => {
  return (
    <div style={{
      background: '#fff', padding: '8px 20px',
      borderBottom: '1px solid #f0f0f0',
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    }} data-dev="智能报价 > 全局栏 | global_bar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <Space size={4}>
          <FileTextOutlined style={{ color: '#007AFF', fontSize: 16 }} />
          <Text strong style={{ fontSize: 16 }}>智能报价</Text>
        </Space>
        {prefilledCustomer && (
          <Text style={{
            fontSize: 11, color: '#0050b3', background: '#e6f7ff',
            padding: '2px 10px', borderRadius: 10, cursor: 'pointer',
          }} onClick={onCustomerClick}>
            {prefilledCustomer.name} · {prefilledCustomer.community} {prefilledCustomer.house_area}㎡
          </Text>
        )}
      </div>
      <Space>
        <Button size="small" icon={<PlusOutlined />} onClick={onNewQuote}>新建</Button>
        <Button size="small" icon={<FileTextOutlined />} onClick={onSaveAsTemplate}>模板</Button>
        <Button size="small" icon={<CloseCircleOutlined />} onClick={onExit}>退出</Button>
      </Space>
    </div>
  );
};

export default QuoteToolbar;
