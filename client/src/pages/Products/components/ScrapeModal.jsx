import React, { useState } from 'react';
import { Modal, Input, message } from 'antd';
import { LinkOutlined } from '@ant-design/icons';
import request from '../../../utils/request';

export default function ScrapeModal({ open, onClose, onTaskCreated }) {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    let trimmed = url.trim();
    if (!trimmed) return message.warning('请输入商品链接');

    // 自动补全协议
    if (!/^https?:\/\//i.test(trimmed)) {
      trimmed = 'https://' + trimmed;
    }

    try {
      const hostname = new URL(trimmed).hostname;
      if (!hostname.includes('taobao.com') && !hostname.includes('tmall.com') && !hostname.includes('jd.com')) {
        return message.warning('仅支持淘宝(tmall.com/taobao.com)和京东(jd.com)的商品链接');
      }
    } catch {
      return message.warning('请输入有效的URL链接');
    }

    setLoading(true);
    try {
      const res = await request.post('/products/scrape', { url: trimmed });
      const taskId = (res.data || res).task_id;
      onTaskCreated(taskId, trimmed);
      message.success('已开始后台抓取，完成后会通知你');
      setUrl('');
      onClose();
    } catch (err) {
      message.error(err?.error || err?.message || '抓取启动失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title="从电商导入商品"
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      okText="开始抓取"
      cancelText="取消"
      confirmLoading={loading}
      destroyOnHidden
    >
      <div style={{ marginTop: 8 }}>
        <p style={{ color: '#86868b', fontSize: 13, marginBottom: 12 }}>
          粘贴淘宝或京东商品页面的完整链接，系统将自动抓取商品名称、图片、价格、规格和详情。
        </p>
        <Input
          prefix={<LinkOutlined style={{ color: '#bfbfbf' }} />}
          placeholder="粘贴商品链接，如 https://item.taobao.com/..."
          value={url}
          onChange={e => setUrl(e.target.value)}
          onPressEnter={handleSubmit}
          size="large"
          style={{ borderRadius: 10 }}
        />
      </div>
    </Modal>
  );
}
