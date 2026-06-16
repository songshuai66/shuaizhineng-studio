import { Input, Select, Button, Space, Row, Col } from 'antd';
import { SearchOutlined, ReloadOutlined } from '@ant-design/icons';
import { useBusinessLineOptions } from '../../../hooks/useBusinessLine';

const DesignFilterBar = ({
  keyword,
  setKeyword,
  planName,
  setPlanName,
  filterBusinessLine,
  setFilterBusinessLine,
  onSearch,
  onReset,
}) => {
  const { options: businessLineOptions } = useBusinessLineOptions();
  return (
    <Row gutter={[16, 16]} align="middle">
      <Col flex="auto">
        <Space wrap size={12}>
          <Input
            placeholder="请输入客户姓名/手机号码/项目地址"
            prefix={<SearchOutlined />}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onPressEnter={onSearch}
            style={{ width: 280 }}
            allowClear
          />
          <Input
            placeholder="请输入方案名称"
            value={planName}
            onChange={(e) => setPlanName(e.target.value)}
            onPressEnter={onSearch}
            style={{ width: 200 }}
            allowClear
          />
          <Select
            placeholder="业务线"
            value={filterBusinessLine}
            onChange={setFilterBusinessLine}
            allowClear
            style={{ width: 140 }}
            options={businessLineOptions}
          />
        </Space>
      </Col>
      <Col>
        <Space>
          <Button type="primary" icon={<SearchOutlined />} onClick={onSearch}>搜索</Button>
          <Button icon={<ReloadOutlined />} onClick={onReset}>重置</Button>
        </Space>
      </Col>
    </Row>
  );
};

export default DesignFilterBar;
