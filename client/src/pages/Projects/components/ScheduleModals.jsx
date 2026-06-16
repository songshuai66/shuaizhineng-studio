import React from 'react';
import { Modal, Form, Input, InputNumber, Select, DatePicker, Space, Row, Col, Upload, Checkbox, Button } from 'antd';
import { PlusOutlined, EditOutlined, CheckCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { EXPENSE_CATEGORIES } from '../config/statusConfig';

const ACCEPTANCE_CHECKLIST = [
  '所有功能测试通过',
  '外观无明显瑕疵/划痕',
  '施工工艺符合标准规范',
  '现场清理修复完毕',
  '客户确认签字',
];

export default function ScheduleModals({
  activeNode, progressModalOpen, setProgressModalOpen, progressForm,
  expenseModalOpen, setExpenseModalOpen,
  inspectionModalOpen, setInspectionModalOpen, inspectionPhotos, setInspectionPhotos,
  acceptanceModalOpen, setAcceptanceModalOpen, acceptancePhotos, setAcceptancePhotos,
  form, inspectionChecklist,
  updateProgress, addExpense, addInspection, addAcceptance,
}) {
  return (
    <>
      <Modal
        title={<Space><EditOutlined /><span>修改进度 - {activeNode?.name || ''}</span></Space>}
        open={progressModalOpen} onOk={updateProgress}
        onCancel={() => { setProgressModalOpen(false); progressForm.resetFields(); }}
        destroyOnHidden width={480}
        data-dev="施工进度 > 弹窗 > 修改进度 | schedule:modal-progress"
      >
        <Form form={progressForm} layout="vertical">
          <Form.Item name="status" label="节点状态" rules={[{ required: true }]} data-dev="施工进度 > 修改进度 > 状态 | progress:status">
            <Select options={['未开始', '进行中', '暂停中', '已完成'].map(s => ({ label: s, value: s }))} />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="start_on" label="开始日期" data-dev="施工进度 > 修改进度 > 开始日期 | progress:start_on"><DatePicker style={{ width: '100%' }} /></Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="end_on" label="完成日期" data-dev="施工进度 > 修改进度 > 完成日期 | progress:end_on"><DatePicker style={{ width: '100%' }} /></Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="actual_labor_cost" label="实际人工成本" data-dev="施工进度 > 修改进度 > 实际人工 | progress:actual_labor"><InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" /></Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="actual_material_cost" label="实际材料成本" data-dev="施工进度 > 修改进度 > 实际材料 | progress:actual_material"><InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" /></Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <Modal
        title="添加支出" open={expenseModalOpen} onOk={addExpense}
        onCancel={() => { setExpenseModalOpen(false); form.resetFields(); }}
        destroyOnHidden data-dev="施工进度 > 弹窗 > 添加支出 | schedule:modal-expense"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="expense_category" label="支出类别" rules={[{ required: true }]} data-dev="施工进度 > 支出 > 类别 | expense:category">
            <Select options={EXPENSE_CATEGORIES.map(t => ({ label: t, value: t }))} />
          </Form.Item>
          <Form.Item name="expense_name" label="支出名称" rules={[{ required: true }]} data-dev="施工进度 > 支出 > 名称 | expense:name"><Input placeholder="例如: 木工人工-王师傅" /></Form.Item>
          <Space>
            <Form.Item name="unit_price" label="单价" rules={[{ required: true }]} data-dev="施工进度 > 支出 > 单价 | expense:unit_price"><InputNumber min={0} precision={2} style={{ width: 150 }} /></Form.Item>
            <Form.Item name="quantity" label="数量" initialValue={1} data-dev="施工进度 > 支出 > 数量 | expense:quantity"><InputNumber min={1} style={{ width: 100 }} /></Form.Item>
          </Space>
          <Form.Item name="expense_on" label="发生日期" data-dev="施工进度 > 支出 > 日期 | expense:date"><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="remark" label="备注" data-dev="施工进度 > 支出 > 备注 | expense:remark"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>

      <Modal
        title={<Space><CheckCircleOutlined /><span>添加巡检 - {activeNode?.name || ''}</span></Space>}
        open={inspectionModalOpen} onOk={addInspection}
        onCancel={() => { setInspectionModalOpen(false); setInspectionPhotos([]); form.resetFields(); }}
        destroyOnHidden width={640}
        data-dev="施工进度 > 弹窗 > 添加巡检 | schedule:modal-inspection"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="checklist" label="巡检项（勾选通过项）" data-dev="施工进度 > 巡检 > 巡检项 | inspection:checklist">
            <Checkbox.Group style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {inspectionChecklist.map((item, i) => (
                <Checkbox key={i} value={item} style={{ fontSize: 13 }}>{item}</Checkbox>
              ))}
            </Checkbox.Group>
          </Form.Item>
          <Form.Item name="result" label="巡检结果" rules={[{ required: true }]} data-dev="施工进度 > 巡检 > 结果 | inspection:result">
            <Select options={[{ label: '合格', value: '合格' }, { label: '不合格', value: '不合格' }]} />
          </Form.Item>
          <Form.Item name="issues" label="问题备注" data-dev="施工进度 > 巡检 > 问题 | inspection:issues">
            <Input.TextArea rows={3} placeholder="如有不合格项请说明..." />
          </Form.Item>
          <Form.Item name="inspection_date" label="巡检日期" data-dev="施工进度 > 巡检 > 日期 | inspection:date">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="现场照片" data-dev="施工进度 > 巡检 > 照片 | inspection:photos">
            <Upload
              listType="picture-card"
              fileList={inspectionPhotos.map((f, i) => ({ uid: `-${i}`, name: f.name, status: 'done', url: URL.createObjectURL(f) }))}
              onRemove={(file) => { setInspectionPhotos(prev => prev.filter((_, i) => `-${i}` !== file.uid)); }}
              beforeUpload={(file) => { setInspectionPhotos(prev => [...prev, file]); return false; }}
              maxCount={9}
            >
              {inspectionPhotos.length >= 9 ? null : <div><PlusOutlined /><div style={{ marginTop: 8 }}>上传</div></div>}
            </Upload>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={<Space><CheckCircleOutlined /><span>添加验收 - {activeNode?.name || ''}</span></Space>}
        open={acceptanceModalOpen} onOk={addAcceptance}
        onCancel={() => { setAcceptanceModalOpen(false); setAcceptancePhotos([]); form.resetFields(); }}
        destroyOnHidden width={640}
        data-dev="施工进度 > 弹窗 > 添加验收 | schedule:modal-acceptance"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="checklist" label="验收项（勾选通过项）" data-dev="施工进度 > 验收 > 验收项 | acceptance:checklist">
            <Checkbox.Group style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {ACCEPTANCE_CHECKLIST.map((item, i) => (
                <Checkbox key={i} value={item} style={{ fontSize: 13 }}>{item}</Checkbox>
              ))}
            </Checkbox.Group>
          </Form.Item>
          <Form.Item name="status" label="验收结果" rules={[{ required: true }]} data-dev="施工进度 > 验收 > 结果 | acceptance:status">
            <Select options={[{ label: '通过（自动推进下一阶段）', value: '通过' }, { label: '不通过', value: '不通过' }]} />
          </Form.Item>
          <Form.Item name="opinion" label="验收意见" data-dev="施工进度 > 验收 > 意见 | acceptance:opinion">
            <Input.TextArea rows={3} placeholder="验收意见..." />
          </Form.Item>
          <Form.Item name="acceptance_date" label="验收日期" data-dev="施工进度 > 验收 > 日期 | acceptance:date">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="验收照片" data-dev="施工进度 > 验收 > 照片 | acceptance:photos">
            <Upload
              listType="picture-card"
              fileList={acceptancePhotos.map((f, i) => ({ uid: `-${i}`, name: f.name, status: 'done', url: URL.createObjectURL(f) }))}
              onRemove={(file) => { setAcceptancePhotos(prev => prev.filter((_, i) => `-${i}` !== file.uid)); }}
              beforeUpload={(file) => { setAcceptancePhotos(prev => [...prev, file]); return false; }}
              maxCount={9}
            >
              {acceptancePhotos.length >= 9 ? null : <div><PlusOutlined /><div style={{ marginTop: 8 }}>上传</div></div>}
            </Upload>
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
