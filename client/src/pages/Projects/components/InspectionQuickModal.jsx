import { Modal, Form, Input, Select, DatePicker, Upload } from 'antd';
import { PlusOutlined } from '@ant-design/icons';

export default function InspectionQuickModal({ open, inspectionProject, photos, setPhotos, form, onOk, onCancel }) {
  return (
    <Modal
      title={`添加巡检 - ${inspectionProject?.name || ''}`}
      open={open}
      onOk={onOk}
      onCancel={onCancel}
      destroyOnHidden
      width={560}
      data-dev="项目列表 > 快捷 > 巡检弹窗 | inspection"
    >
      <Form form={form} layout="vertical">
        <Form.Item name="result" label="巡检结果" rules={[{ required: true }]}>
          <Select options={[{ label: '合格', value: '合格' }, { label: '不合格', value: '不合格' }]} />
        </Form.Item>
        <Form.Item name="issues" label="问题描述"><Input.TextArea rows={3} placeholder="如发现问题请描述..." /></Form.Item>
        <Form.Item name="inspection_date" label="巡检日期"><DatePicker style={{ width: '100%' }} /></Form.Item>
        <Form.Item label="现场照片">
          <Upload
            listType="picture-card"
            fileList={photos.map((f, i) => ({ uid: `-${i}`, name: f.name, status: 'done', url: URL.createObjectURL(f), originFileObj: f }))}
            onRemove={(file) => { setPhotos(prev => prev.filter((_, i) => `-${i}` !== file.uid)); }}
            beforeUpload={(file) => { setPhotos(prev => [...prev, file]); return false; }}
            maxCount={9}
          >
            {photos.length >= 9 ? null : <div><PlusOutlined /><div style={{ marginTop: 8 }}>上传</div></div>}
          </Upload>
        </Form.Item>
      </Form>
    </Modal>
  );
}
