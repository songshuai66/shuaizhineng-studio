import React from 'react';
import { Drawer, Descriptions, Tag, Card, Button, Space, Image, Upload, message, Modal, Input } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, RollbackOutlined, UploadOutlined } from '@ant-design/icons';
import request from '../../../utils/request';

export default function ExpenseDetailDrawer({
  detailOpen, setDetailOpen, detailData, fetchDetail,
  APPROVAL_COLORS, PAYMENT_COLORS, handleApprove, handleWithdraw,
}) {
  const uploadVoucher = async ({ file, onSuccess, onError }) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      await request.post(`/project-expenses/${detailData.id}/vouchers`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      message.success('凭证上传成功');
      fetchDetail(detailData.id);
      onSuccess();
    } catch { onError(new Error('上传失败')); }
  };

  return (
    <Drawer title="支出详情" open={detailOpen} onClose={() => setDetailOpen(false)} size={600} data-dev="项目支出 > 抽屉 > 支出详情 | expenses:drawer-detail">
      {detailData && (
        <div>
          <Descriptions bordered size="small" column={2} style={{ marginBottom: 16 }}>
            <Descriptions.Item label="审批状态" span={1}>
              <Tag color={APPROVAL_COLORS[detailData.approval_status]}>{detailData.approval_status}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="付款状态" span={1}>
              <Tag color={PAYMENT_COLORS[detailData.payment_status]}>{detailData.payment_status}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="支出类别">{detailData.expense_category}</Descriptions.Item>
            <Descriptions.Item label="支出名称">{detailData.expense_name}</Descriptions.Item>
            <Descriptions.Item label="金额">¥{Number(detailData.amount).toLocaleString()}</Descriptions.Item>
            <Descriptions.Item label="税额">¥{Number(detailData.tax_amount || 0).toFixed(2)}</Descriptions.Item>
            <Descriptions.Item label="含税总额">¥{Number(detailData.total_cost || 0).toLocaleString()}</Descriptions.Item>
            <Descriptions.Item label="发生日期">{detailData.expense_on}</Descriptions.Item>
            <Descriptions.Item label="项目">{detailData.project_name}</Descriptions.Item>
            <Descriptions.Item label="节点">{detailData.node_name || '-'}</Descriptions.Item>
            <Descriptions.Item label="供应商">{detailData.supplier_name || '-'}</Descriptions.Item>
            <Descriptions.Item label="发票类型">{detailData.invoice_type || '-'}</Descriptions.Item>
            <Descriptions.Item label="发票号码">{detailData.invoice_number || '-'}</Descriptions.Item>
            <Descriptions.Item label="OCR识别" span={2}>
              {detailData.ocr_status === '已识别'
                ? <Tag color="green">已识别 (置信度 {(detailData.ocr_confidence * 100).toFixed(0)}%)</Tag>
                : <Tag>未识别</Tag>}
            </Descriptions.Item>
            {detailData.ocr_text && (
              <Descriptions.Item label="OCR原文" span={2}>
                <pre style={{ margin: 0, fontSize: 12, whiteSpace: 'pre-wrap', background: '#f5f5f5', padding: 8, borderRadius: 4 }}>{detailData.ocr_text}</pre>
              </Descriptions.Item>
            )}
            <Descriptions.Item label="备注" span={2}>{detailData.remark || '-'}</Descriptions.Item>
            {detailData.reject_reason && (
              <Descriptions.Item label="驳回原因" span={2}>
                <span style={{ color: '#ff4d4f' }}>{detailData.reject_reason}</span>
              </Descriptions.Item>
            )}
          </Descriptions>

          {detailData.vouchers && detailData.vouchers.length > 0 && (
            <Card size="small" title="凭证图片" style={{ marginBottom: 16 }}>
              <Image.PreviewGroup>
                <Space wrap>
                  {detailData.vouchers.map(v => (
                    <Image key={v.id} width={120} height={120}
                      src={`/uploads/vouchers/${v.file_path.split('/').pop()}`}
                      fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN88P/BfwAJhAP7qQ0f0QAAAABJRU5ErkJggg=="
                    />
                  ))}
                </Space>
              </Image.PreviewGroup>
            </Card>
          )}

          {detailData.approval_status === '待审批' && (
            <Space>
              <Button type="primary" icon={<CheckCircleOutlined />} data-dev="项目支出 > 详情 > 审批通过 | btn-approve" onClick={() => handleApprove(detailData.id, 'approve')}>审批通过</Button>
              <Button danger icon={<CloseCircleOutlined />} data-dev="项目支出 > 详情 > 驳回 | btn-reject" onClick={() => { let reason = ''; Modal.confirm({ title: '驳回原因', content: <Input.TextArea rows={3} onChange={e => { reason = e.target.value; }} />, onOk: () => handleApprove(detailData.id, 'reject', reason) }); }}>驳回</Button>
            </Space>
          )}
          {detailData.approval_status === '已驳回' && (
            <Button icon={<RollbackOutlined />} data-dev="项目支出 > 详情 > 重新提交 | btn-withdraw" onClick={() => handleWithdraw(detailData.id)}>重新提交</Button>
          )}

          <div style={{ marginTop: 16 }}>
            <Upload
              customRequest={uploadVoucher}
              multiple
              listType="picture-card"
            >
              <div><UploadOutlined /><br />上传凭证</div>
            </Upload>
          </div>
        </div>
      )}
    </Drawer>
  );
}
