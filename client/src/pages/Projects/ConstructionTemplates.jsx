import React, { useState } from 'react';
import { Button, Form, Switch, Space, Card, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, CaretRightOutlined, CaretDownOutlined } from '@ant-design/icons';
import DraggableTable from '../../components/DraggableTable';
import { useTemplateData } from './hooks/useTemplateData';
import { useTemplateNodes } from './hooks/useTemplateNodes';
import TemplateFormModal from './components/TemplateFormModal';
import TemplateNodeTable from './components/TemplateNodeTable';

export default function ConstructionTemplates() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form] = Form.useForm();
  const [expandedRowKeys, setExpandedRowKeys] = useState([]);
  const [addNodeTplId, setAddNodeTplId] = useState(null);
  const [addNodeForm] = Form.useForm();
  const [copyFromId, setCopyFromId] = useState(null);

  const { data, loading, fetchData, handleSubmit, handleDelete, handleStatusToggle, handleSortEnd } = useTemplateData();
  const { nodesMap, setNodesMap, nodesLoading, loadNodes, handleNodeCellSave, handleNodeSwitch, handleNodeDelete, handleAddNode } = useTemplateNodes();

  const columns = [
    { title: '类别名称', dataIndex: 'name', width: 100, render: v => <span data-dev="项目类别 > 列表 > 类别名称 | name">{v}</span> },
    { title: '描述', dataIndex: 'description', width: 200, ellipsis: true, render: v => <span data-dev="项目类别 > 列表 > 描述 | description">{v || '-'}</span> },
    { title: '节点数', dataIndex: 'nodes', width: 64, align: 'center', render: (v, r) => <span data-dev="项目类别 > 列表 > 节点数 | nodes">{nodesMap[r.id]?.length ?? (v?.length || 0)}</span> },
    {
      title: '状态', dataIndex: 'status', width: 90, align: 'center',
      render: (v, r) => (
        <span data-dev="项目类别 > 列表 > 状态开关 | status">
          <Switch size="small" checked={v === 1} checkedChildren="启用" unCheckedChildren="禁用" onChange={(checked) => handleStatusToggle(r, checked)} />
        </span>
      ),
    },
    {
      title: '操作', width: 150, align: 'center',
      render: (_, r) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EditOutlined />} data-dev="项目类别 > 列表 > 编辑 | action:edit" onClick={() => { setEditItem(r); form.setFieldsValue(r); setModalOpen(true); }}>编辑</Button>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id, nodesMap, setNodesMap, expandedRowKeys, setExpandedRowKeys)}>
            <Button type="link" size="small" danger data-dev="项目类别 > 列表 > 删除 | action:delete">删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }} data-dev="项目类别 > 操作栏 | categories:toolbar">
        <Button type="primary" icon={<PlusOutlined />} data-dev="项目类别 > 新增按钮 | btn-add" onClick={() => { setEditItem(null); setCopyFromId(null); form.resetFields(); setModalOpen(true); }}>新增项目类别</Button>
      </Card>
      <DraggableTable
        dataSource={data}
        columns={columns}
        rowKey="id"
        loading={loading}
        pagination={false}
        size="small"
        showDragHandle
        onSortEnd={handleSortEnd}
        data-dev="项目类别 > 数据表格 | templates:table"
        expandable={{
          expandedRowKeys,
          onExpandedRowsChange: (keys) => {
            setExpandedRowKeys(keys);
            keys.forEach(k => loadNodes(k));
          },
          expandedRowRender: (record) => (
            <TemplateNodeTable
              tplId={record.id}
              nodes={nodesMap[record.id] || []}
              loading={nodesLoading[record.id]}
              addNodeTplId={addNodeTplId}
              setAddNodeTplId={setAddNodeTplId}
              addNodeForm={addNodeForm}
              handleNodeCellSave={handleNodeCellSave}
              handleNodeSwitch={handleNodeSwitch}
              handleNodeDelete={handleNodeDelete}
              handleAddNode={handleAddNode}
              fetchData={fetchData}
              setNodesMap={setNodesMap}
              loadNodes={loadNodes}
            />
          ),
          rowExpandable: () => true,
          expandIcon: ({ expanded, onExpand, record }) =>
            expanded ? (
              <CaretDownOutlined onClick={e => onExpand(record, e)} style={{ fontSize: 12, color: '#1677ff', cursor: 'pointer' }} />
            ) : (
              <CaretRightOutlined onClick={e => onExpand(record, e)} style={{ fontSize: 12, color: '#1677ff', cursor: 'pointer' }} />
            ),
        }}
      />
      <TemplateFormModal
        modalOpen={modalOpen} setModalOpen={setModalOpen}
        editItem={editItem} setEditItem={setEditItem}
        copyFromId={copyFromId} setCopyFromId={setCopyFromId}
        form={form} data={data}
        handleSubmit={handleSubmit} fetchData={fetchData}
      />
    </div>
  );
}
