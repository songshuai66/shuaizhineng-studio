import { Modal, Form, Select, Radio, Upload, Button, message } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { useState, useEffect } from 'react';
import request from '../../../utils/request';

export default function SignModal({ open, contract, onClose, onSuccess }) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [seals, setSeals] = useState([]);

  useEffect(() => {
    if (open) {
      request.get('/contract-seals').then(res => setSeals((res.data?.list || []).map(s => ({ label: s.name, value: s.id })))).catch(() => {});
      form.resetFields();
    }
  }, [open]);

  const handleSign = async () => {
    try {
      setLoading(true);
      const values = await form.validateFields();
      await request.put(`/contracts/${contract.id}/sign`, { sign_type: values.sign_type, sign_mode: values.sign_mode || 'electronic' });
      message.success('签署成功');
      onSuccess?.();
      onClose();
    } catch (e) { if (e?.errorFields) return; message.error(e?.message || '签署失败'); }
    finally { setLoading(false); }
  };

  const nextSignType = contract?.status === '待签署' ? 'customer' : 'company';

  return (
    <Modal title="合同签署" open={open} onOk={handleSign} onCancel={onClose} confirmLoading={loading} destroyOnHidden>
      <Form form={form} layout="vertical" initialValues={{ sign_type: nextSignType, sign_mode: 'electronic' }}>
        <Form.Item name="sign_type" label="签署方">
          <Radio.Group>
            {contract?.status === '待签署' && <Radio.Button value="customer">客户签署</Radio.Button>}
            {contract?.status !== '已签署' && <Radio.Button value="company">公司签署</Radio.Button>}
          </Radio.Group>
        </Form.Item>
        <Form.Item name="sign_mode" label="签署方式">
          <Radio.Group>
            <Radio.Button value="electronic">电子签章</Radio.Button>
            <Radio.Button value="upload">上传签署件</Radio.Button>
          </Radio.Group>
        </Form.Item>
        {form.getFieldValue('sign_mode') === 'electronic' && (
          <Form.Item name="seal_id" label="选择印章">
            <Select options={seals} placeholder="选择签章" />
          </Form.Item>
        )}
        {form.getFieldValue('sign_mode') === 'upload' && (
          <Form.Item name="file" label="上传签署件"><Upload><Button icon={<UploadOutlined />}>选择文件</Button></Upload></Form.Item>
        )}
      </Form>
    </Modal>
  );
}
