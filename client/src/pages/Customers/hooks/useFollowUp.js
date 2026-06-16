import { useState, useEffect } from 'react';
import { message, Modal } from 'antd';
import request from '../../../utils/request';

export function useFollowUp({ fetchList }) {
  const [followUpVisible, setFollowUpVisible] = useState(false);
  const [followUpCustomer, setFollowUpCustomer] = useState(null);
  const [followUpLogs, setFollowUpLogs] = useState([]);
  const [followUpContent, setFollowUpContent] = useState('');
  const [followUpStatus, setFollowUpStatus] = useState('');
  const [followUpSubmitting, setFollowUpSubmitting] = useState(false);

  const fetchFollowUpLogs = async (customerId) => {
    try {
      const res = await request.get(`/customers/${customerId}/logs`);
      setFollowUpLogs((res.data?.data || res.data || []).reverse());
    } catch {
      setFollowUpLogs([]);
    }
  };

  const handleFollowUp = (record) => {
    setFollowUpCustomer(record);
    setFollowUpContent('');
    setFollowUpStatus(record.follow_status || '');
    fetchFollowUpLogs(record.id);
    setFollowUpVisible(true);
  };

  const handleAddFollowUp = async () => {
    if (!followUpContent.trim() && !followUpStatus) {
      message.warning('请填写跟进内容或选择跟进状态');
      return;
    }
    try {
      setFollowUpSubmitting(true);
      await request.post(`/customers/${followUpCustomer.id}/logs`, {
        new_status: followUpStatus || followUpCustomer.follow_status || '跟进中',
        remark: followUpContent,
      });
      if (followUpStatus && followUpStatus !== followUpCustomer.follow_status) {
        await request.put(`/customers/${followUpCustomer.id}`, { follow_status: followUpStatus });
      }
      message.success('跟进成功');
      if (followUpStatus === '已成交') {
        Modal.confirm({
          title: '客户已成交',
          content: '是否立即为该客户创建施工项目？',
          okText: '创建项目',
          cancelText: '稍后',
          onOk: () => {
            window.open(`/projects/list?customer_id=${followUpCustomer.id}&action=create`, '_blank');
          },
        });
      }
      setFollowUpContent('');
      fetchFollowUpLogs(followUpCustomer.id);
      fetchList();
    } catch {
      message.error('跟进失败');
    } finally {
      setFollowUpSubmitting(false);
    }
  };

  return {
    followUpVisible, setFollowUpVisible,
    followUpCustomer, followUpLogs,
    followUpContent, setFollowUpContent,
    followUpStatus, setFollowUpStatus,
    followUpSubmitting,
    handleFollowUp, handleAddFollowUp,
  };
}
