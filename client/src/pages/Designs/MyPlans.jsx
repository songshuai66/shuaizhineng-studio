import { useState, useMemo } from 'react';
import {
  Table, Button, Space, Card, Badge, Dropdown, Form, Row, Col,
  Typography,
} from 'antd';
import {
  PlusOutlined, ExportOutlined, DownOutlined,
} from '@ant-design/icons';
import { useMyPlansData } from './hooks/useMyPlansData';
import { useMyPlansHandlers } from './hooks/useMyPlansHandlers';
import { useMyPlansColumns } from './hooks/useMyPlansColumns';
import DesignFilterBar from './components/DesignFilterBar';
import MyPlansFormModal from './components/MyPlansFormModal';
import MyPlansDetailModal from './components/MyPlansDetailModal';

const MyPlans = () => {
  const [editingId, setEditingId] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [currentRecord, setCurrentRecord] = useState(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [form] = Form.useForm();

  const {
    list, loading, total,
    page, setPage, pageSize, setPageSize,
    keyword, setKeyword, planName, setPlanName,
    filterBusinessLine, setFilterBusinessLine,
    fetchList,
  } = useMyPlansData();

  const {
    handleAdd, handleEdit, handleView,
    handleDelete, handleCopy, handleModalOk,
  } = useMyPlansHandlers({
    fetchList, setPage,
    editingId, setEditingId,
    setModalVisible, setDetailVisible, setCurrentRecord,
    form,
  });

  const columns = useMyPlansColumns({ handleView, handleEdit, handleCopy, handleDelete });

  // Stats from list data
  const stats = useMemo(() => {
    const designCount = list.filter(d => d.file_path).length;
    const quoteCount = list.filter(d => !d.file_path).length;
    const amountSum = list.reduce((s, d) => s + Number(d.total_price || 0), 0);
    return { designCount, quoteCount, amountSum };
  }, [list]);

  const handleSearch = () => {
    setPage(1);
    setSelectedRowKeys([]);
    fetchList(1);
  };

  const handleReset = () => {
    setKeyword('');
    setPlanName('');
    setFilterBusinessLine(undefined);
    setSelectedRowKeys([]);
    setPage(1);
    fetchList(1, undefined, { keyword: '', planName: '', filterBusinessLine: undefined });
  };

  return (
    <div data-dev="我的方案 | my_plans">
      {/* Stats Cards */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <div data-dev="我的方案 > 统计卡片 | total_plans" style={{ background: '#f5f5f7', borderRadius: 12, padding: '16px 20px' }}>
            <div style={{ fontSize: 13, color: '#86868b' }}>方案总数</div>
            <div style={{ fontSize: 28, fontWeight: 700 }}>{total}</div>
          </div>
        </Col>
        <Col xs={12} sm={6}>
          <div data-dev="我的方案 > 统计卡片 | design_count" style={{ background: '#e6f7ff', borderRadius: 12, padding: '16px 20px' }}>
            <div style={{ fontSize: 13, color: '#86868b' }}>设计案</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#1677ff' }}>{stats.designCount}</div>
          </div>
        </Col>
        <Col xs={12} sm={6}>
          <div data-dev="我的方案 > 统计卡片 | quote_count" style={{ background: '#f0fdf4', borderRadius: 12, padding: '16px 20px' }}>
            <div style={{ fontSize: 13, color: '#86868b' }}>报价案</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#52c41a' }}>{stats.quoteCount}</div>
          </div>
        </Col>
        <Col xs={12} sm={6}>
          <div data-dev="我的方案 > 统计卡片 | total_amount" style={{ background: '#fff7ed', borderRadius: 12, padding: '16px 20px' }}>
            <div style={{ fontSize: 13, color: '#86868b' }}>金额总计</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#faad14' }}>¥{stats.amountSum.toFixed(0)}</div>
          </div>
        </Col>
      </Row>

      <Card data-dev="我的方案 > 筛选区 | filter_bar" style={{ marginBottom: 16 }}>
        <DesignFilterBar
          keyword={keyword}
          setKeyword={setKeyword}
          planName={planName}
          setPlanName={setPlanName}
          filterBusinessLine={filterBusinessLine}
          setFilterBusinessLine={setFilterBusinessLine}
          onSearch={handleSearch}
          onReset={handleReset}
        />
      </Card>

      <Card
        data-dev="我的方案 > 方案表格 | plan_table"
        title={
          <Space>
            <span>我的方案</span>
            <Badge count={total} style={{ backgroundColor: '#007AFF' }} />
          </Space>
        }
        extra={
          <Space>
            <Button data-dev="我的方案 > 工具栏 | 新增方案" type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新增方案</Button>
            <Button data-dev="我的方案 > 工具栏 | 导出" icon={<ExportOutlined />}>导出</Button>
            <Dropdown
              menu={{ items: [{ key: 'batch_delete', label: '批量删除', danger: true }] }}
              trigger={['click']}
            >
              <Button data-dev="我的方案 > 工具栏 | 批量操作">批量操作 <DownOutlined /></Button>
            </Dropdown>
          </Space>
        }
      >
        <Table
          columns={columns}
          dataSource={list}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1200 }}
          rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条记录`,
            onChange: (p, ps) => { setPage(p); setPageSize(ps); },
          }}
        />
      </Card>

      <MyPlansFormModal
        editingId={editingId}
        modalVisible={modalVisible}
        form={form}
        handleModalOk={handleModalOk}
        setModalVisible={setModalVisible}
      />

      <MyPlansDetailModal
        detailVisible={detailVisible}
        currentRecord={currentRecord}
        setDetailVisible={setDetailVisible}
      />
    </div>
  );
};

export default MyPlans;
