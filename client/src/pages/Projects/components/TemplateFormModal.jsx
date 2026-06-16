import React from 'react';
import { Modal, Form, Input, Select, Switch, message } from 'antd';

export default function TemplateFormModal({
  modalOpen, setModalOpen, editItem, setEditItem,
  copyFromId, setCopyFromId, form, data,
  handleSubmit, fetchData,
}) {
  const onOk = async () => {
    try {
      const values = await form.validateFields();
      await handleSubmit(values, editItem, copyFromId);
      message.success(editItem ? '更新成功' : '添加成功');
      setModalOpen(false); form.resetFields(); setEditItem(null); setCopyFromId(null); fetchData();
    } catch (e) {
      if (e?.errorFields) return;
      message.error(e?.message || '操作失败');
    }
  };

  return (
    <Modal
      title={editItem ? '编辑项目类别' : '新增项目类别'}
      open={modalOpen}
      onOk={onOk}
      onCancel={() => { setModalOpen(false); form.resetFields(); setEditItem(null); setCopyFromId(null); }}
      destroyOnHidden
      data-dev="项目类别 > 弹窗 > 新增/编辑 | categories:modal"
    >
      <Form form={form} layout="vertical">
        <Form.Item name="name" label="类别名称" rules={[{ required: true, message: '请输入' }]} data-dev="项目类别 > 弹窗 > 类别名称 | name"><Input placeholder="如：智能整装、全屋智能" /></Form.Item>
        {!editItem && (
          <Form.Item name="copy_from" label="复制自（可选）" data-dev="项目类别 > 弹窗 > 复制自 | copy_from">
            <Select
              placeholder="选择已有模板复制其节点"
              allowClear
              showSearch
              optionFilterProp="label"
              value={copyFromId}
              onChange={setCopyFromId}
              options={data.filter(d => d.status === 1).map(d => ({ label: d.name, value: d.id }))}
            />
          </Form.Item>
        )}
        <Form.Item name="description" label="描述" data-dev="项目类别 > 弹窗 > 描述 | description"><Input.TextArea rows={2} /></Form.Item>
        <Form.Item name="status" label="状态" valuePropName="checked" initialValue={1} getValueFromEvent={v => v ? 1 : 0} data-dev="项目类别 > 弹窗 > 状态 | status"><Switch checkedChildren="启用" unCheckedChildren="禁用" defaultChecked /></Form.Item>
      </Form>
    </Modal>
  );
}
