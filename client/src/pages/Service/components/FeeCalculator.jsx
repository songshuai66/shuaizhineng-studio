import { Descriptions, Spin, Tag } from 'antd';
import { useState, useEffect } from 'react';
import request from '../../../utils/request';

export default function FeeCalculator({ serviceType, isUnderWarranty, hasInstallation, freeVisitsUsed }) {
  const [config, setConfig] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    request.get('/service-fee-config')
      .then(res => setConfig(res.data || {}))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spin size="small" />;

  const visitFee = Number(config.visit_fee) || 0;
  const serviceFeePerHour = Number(config.service_fee_per_hour) || 0;
  const freeLimit = Number(config.free_installation_visits) || 2;
  const freeMonths = Number(config.free_debugging_months) || 12;

  let estimatedFee = 0;
  let description = '';

  if (serviceType === 'debugging') {
    if (isUnderWarranty) {
      description = `系统调试在质保期(${freeMonths}个月)内，免费`;
    } else {
      estimatedFee = visitFee + serviceFeePerHour;
      description = `出质保期，预估：上门费¥${visitFee} + 服务费¥${serviceFeePerHour}`;
    }
  } else if (serviceType === 'installation') {
    const used = freeVisitsUsed || 0;
    const remaining = Math.max(0, freeLimit - used);
    if (remaining > 0) {
      description = `免费额度剩余 ${remaining} 次，本次免费`;
    } else {
      estimatedFee = visitFee + serviceFeePerHour;
      description = `免费额度已用完(${used}/${freeLimit})，预估：上门费¥${visitFee} + 服务费¥${serviceFeePerHour}`;
    }
    if (hasInstallation) {
      description += ' + 安装费(按服务项目另计)';
    }
  } else if (serviceType === 'hardware') {
    if (isUnderWarranty) {
      description = '质保期内，免费换件（先换→后找供应商换）';
    } else {
      estimatedFee = visitFee + serviceFeePerHour;
      description = `出保，预估：上门费¥${visitFee} + 服务费¥${serviceFeePerHour} + 配件费(按产品)`;
    }
  } else if (serviceType === 'renovation') {
    description = '装修售后需人工判定质保/收费';
  } else if (serviceType === 'return') {
    description = `物流费承担方：${config.logistics_payer === 'platform' ? '平台承担' : '客户自付'}`;
  }

  return (
    <Descriptions size="small" column={1} bordered style={{ marginTop: 8 }}>
      <Descriptions.Item label="预估费用">
        {estimatedFee > 0 ? <span style={{ color: '#ff4d4f', fontWeight: 600, fontSize: 16 }}>¥{estimatedFee.toFixed(2)}</span> : <Tag color="green">免费</Tag>}
      </Descriptions.Item>
      <Descriptions.Item label="费用说明">{description}</Descriptions.Item>
    </Descriptions>
  );
}
