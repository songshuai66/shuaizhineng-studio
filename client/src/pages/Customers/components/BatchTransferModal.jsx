import { useState, useEffect } from 'react';
import { Modal, Select, message, Typography } from 'antd';
import request from '../../../utils/request';

const { Text } = Typography;

export function BatchTransferModal({
  visible, setVisible, selectedRowKeys, selectAll,
  list, keyword, filterFollowStatus, createDateRange, updateDateRange, dynamicFilters,
  fetchList,
}) {
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [targetUserId, setTargetUserId] = useState(undefined);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setTargetUserId(undefined);
      setLoadingUsers(true);
      request.get('/users').then(res => {
        const all = (res.data?.data || res.data || []);
        setUsers(all.filter(u => u.status !== 0));
      }).catch(() => message.error('获取用户列表失败')).finally(() => setLoadingUsers(false));
    }
  }, [visible]);

  const handleOk = async () => {
    if (!targetUserId) { message.warning('请选择目标客户经理'); return; }

    setSubmitting(true);
    try {
      let customerIds = selectedRowKeys;
      if (selectAll) {
        const params = { page: 1, limit: 99999, fields: 'id' };
        if (keyword) params.keyword = keyword;
        if (filterFollowStatus.length > 0) params.follow_status = filterFollowStatus.join(',');
        if (createDateRange?.[0]) { params.create_start = createDateRange[0].format('YYYY-MM-DD'); params.create_end = createDateRange[1].format('YYYY-MM-DD'); }
        if (updateDateRange?.[0]) { params.update_start = updateDateRange[0].format('YYYY-MM-DD'); params.update_end = updateDateRange[1].format('YYYY-MM-DD'); }
        if (Object.keys(dynamicFilters || {}).length > 0) params.ext_filters = JSON.stringify(dynamicFilters);
        const res = await request.get('/customers', { params });
        const data = res.data || res;
        const rawList = data.list || data.rows || [];
        customerIds = rawList.map(r => r.id);
      }

      if (customerIds.length === 0) { message.warning('没有可分配的客户'); setSubmitting(false); return; }

      const res = await request.post('/customers/batch-assign', { customer_ids: customerIds, customer_manager_id: targetUserId });
      message.success(res.data?.message || `已分配 ${customerIds.length} 位客户`);
      setVisible(false);
      fetchList();
    } catch (e) {
      message.error(e?.response?.data?.message || '分配失败');
    } finally {
      setSubmitting(false);
    }
  };

  const count = selectAll ? '全部' : selectedRowKeys.length;

  return (
    <Modal
      title="批量转入客户经理"
      open={visible}
      onOk={handleOk}
      onCancel={() => setVisible(false)}
      confirmLoading={submitting}
      okText="确认转入"
      cancelText="取消"
      destroyOnHidden
    >
      <div style={{ marginBottom: 16 }}>
        <Text>已选客户：<Text strong>{count}</Text> 位</Text>
      </div>
      <div>
        <Text style={{ fontSize: 13, display: 'block', marginBottom: 4 }}>目标客户经理</Text>
        <Select
          showSearch
          placeholder="请选择客户经理"
          loading={loadingUsers}
          value={targetUserId}
          onChange={setTargetUserId}
          style={{ width: '100%' }}
          filterOption={(input, option) => (option.label || '').includes(input)}
          options={users.map(u => ({ label: u.display_name || u.username, value: u.id }))}
        />
      </div>
    </Modal>
  );
}
