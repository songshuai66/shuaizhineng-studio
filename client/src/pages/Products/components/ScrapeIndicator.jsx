import React from 'react';
import { LoadingOutlined, CheckCircleOutlined } from '@ant-design/icons';
import useScraperStore from '../../../stores/scraperStore';

export default function ScrapeIndicator() {
  const tasks = useScraperStore(s => s.tasks);
  const openModal = useScraperStore(s => s.openModal);

  const taskList = Object.values(tasks);
  if (taskList.length === 0) return null;

  const processingCount = taskList.filter(t => t.status === 'processing').length;

  const handleOpen = () => {
    const processing = taskList.find(t => t.status === 'processing');
    openModal(processing ? processing.taskId : taskList[taskList.length - 1].taskId);
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 64,
        right: 16,
        zIndex: 1050,
        background: '#fff',
        borderRadius: 10,
        boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
        padding: '10px 14px',
        cursor: 'pointer',
        minWidth: 160,
        fontSize: 13,
      }}
      onClick={handleOpen}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {processingCount > 0 ? (
          <LoadingOutlined style={{ color: '#1677ff', fontSize: 16 }} />
        ) : (
          <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 16 }} />
        )}
        <span>
          {processingCount > 0
            ? `正在导入 ${processingCount} 个商品`
            : '导入完成'}
        </span>
      </div>
    </div>
  );
}
