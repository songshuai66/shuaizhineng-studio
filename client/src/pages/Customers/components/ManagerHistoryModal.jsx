import React, { useEffect, useState } from 'react';
import { Modal, Timeline, Spin, Empty, Tag, Typography } from 'antd';
import { UserSwitchOutlined, ClockCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import request from '../../../utils/request';

const { Text } = Typography;

export function ManagerHistoryModal({ visible, customer, onClose }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible && customer?.id) {
      setLoading(true);
      request.get(`/customers/${customer.id}/manager-history`)
        .then(res => {
          if (res?.code === 200) setHistory(res.data || []);
        })
        .catch(() => setHistory([]))
        .finally(() => setLoading(false));
    }
  }, [visible, customer?.id]);

  return (
    <Modal
      title={
        <span>
          <UserSwitchOutlined style={{ marginRight: 8, color: '#007AFF' }} />
          客户经理历史 — {customer?.name}
        </span>
      }
      open={visible}
      onCancel={onClose}
      footer={null}
      width={500}
      destroyOnHidden
    >
      {loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}><Spin /></div>
      ) : history.length === 0 ? (
        <Empty description="暂无客户经理记录" />
      ) : (
        <Timeline
          items={history.map((h, i) => ({
            color: i === 0 ? 'blue' : 'gray',
            dot: i === 0 ? <ClockCircleOutlined style={{ fontSize: 16 }} /> : undefined,
            children: (
              <div>
                <div style={{ fontWeight: 500 }}>
                  {h.manager_name ? (
                    <Tag color={i === 0 ? 'blue' : 'default'}>{h.manager_name}</Tag>
                  ) : (
                    <Text type="secondary">系统</Text>
                  )}
                  {i === 0 && <Text type="secondary" style={{ fontSize: 12, marginLeft: 4 }}>最近</Text>}
                </div>
                <div style={{ color: '#999', fontSize: 12, marginTop: 2 }}>
                  {dayjs(h.first_at).format('YYYY-MM-DD HH:mm')}
                  {h.last_at !== h.first_at && ` — ${dayjs(h.last_at).format('YYYY-MM-DD HH:mm')}`}
                </div>
              </div>
            ),
          }))}
        />
      )}
    </Modal>
  );
}
