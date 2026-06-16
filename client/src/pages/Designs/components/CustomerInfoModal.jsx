import React, { useEffect, useState } from 'react';
import { Modal, Descriptions, Spin } from 'antd';
import request from '../../../utils/request';

export default function CustomerInfoModal({ visible, customerId, onClose }) {
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible && customerId) {
      setLoading(true);
      request.get(`/customers/${customerId}`).then(res => {
        if (res?.data) setCustomer(res.data);
      }).catch(() => {}).finally(() => setLoading(false));
    } else if (!visible) {
      setCustomer(null);
    }
  }, [visible, customerId]);

  let ext = {};
  if (customer) {
    try { ext = typeof customer.ext_data === 'string' ? JSON.parse(customer.ext_data) : (customer.ext_data || {}); } catch {}
  }

  return (
    <Modal title="客户信息" open={visible} onCancel={onClose} footer={null} width={520}>
      {loading ? <Spin /> : customer ? (
        <Descriptions column={2} size="small" bordered>
          <Descriptions.Item label="姓名">{customer.name || '-'}</Descriptions.Item>
          <Descriptions.Item label="电话">{customer.phone || '-'}</Descriptions.Item>
          <Descriptions.Item label="小区">{ext.estate_name || ext.community || ext.小区 || '-'}</Descriptions.Item>
          <Descriptions.Item label="户号">{ext.house_number || ext.door_number || ext.户号 || '-'}</Descriptions.Item>
          <Descriptions.Item label="面积">{ext.house_area || customer.house_area || '-'}㎡</Descriptions.Item>
          <Descriptions.Item label="来源">{customer.source || '-'}</Descriptions.Item>
          <Descriptions.Item label="等级">{customer.level || '-'}</Descriptions.Item>
          <Descriptions.Item label="需求">{customer.customer_demand || ext.customer_demand || '-'}</Descriptions.Item>
        </Descriptions>
      ) : null}
    </Modal>
  );
}
