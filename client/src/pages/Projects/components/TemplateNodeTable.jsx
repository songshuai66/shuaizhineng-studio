import React from 'react';
import { Button, Card, Form, Input, InputNumber, Switch, Popconfirm, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import request from '../../../utils/request';
import DraggableTable from '../../../components/DraggableTable';
import EditableText from './EditableText';
import EditableNumber from './EditableNumber';

export default function TemplateNodeTable({
  tplId, nodes, loading,
  addNodeTplId, setAddNodeTplId, addNodeForm,
  handleNodeCellSave, handleNodeSwitch, handleNodeDelete, handleAddNode, fetchData,
  setNodesMap, loadNodes,
}) {
  const nodeColumns = [
    { title: '', dataIndex: '_del', width: 40, align: 'center',
      render: (_, r) => (
        <Popconfirm title="删除节点？" onConfirm={() => handleNodeDelete(r.id, tplId, fetchData)}>
          <Button type="link" size="small" danger>删除</Button>
        </Popconfirm>
      ),
    },
    { title: '节点名称', dataIndex: 'name', width: 130,
      render: (v, r) => <EditableText value={v} nodeId={r.id} field="name" onSave={handleNodeCellSave} />,
    },
    { title: '工期', dataIndex: 'estimated_days', width: 52, align: 'center',
      render: (v, r) => <EditableNumber value={v} nodeId={r.id} field="estimated_days" onSave={handleNodeCellSave} />,
    },
    { title: '巡检', dataIndex: 'is_inspection_needed', width: 52, align: 'center',
      render: (v, r) => <Switch size="small" checked={v === 1} onChange={c => handleNodeSwitch(r.id, 'is_inspection_needed', c)} />,
    },
    { title: '验收', dataIndex: 'is_acceptance_needed', width: 52, align: 'center',
      render: (v, r) => <Switch size="small" checked={v === 1} onChange={c => handleNodeSwitch(r.id, 'is_acceptance_needed', c)} />,
    },
    { title: '签字', dataIndex: 'is_signature_needed', width: 52, align: 'center',
      render: (v, r) => <Switch size="small" checked={v === 1} onChange={c => handleNodeSwitch(r.id, 'is_signature_needed', c)} />,
    },
    { title: '启动', dataIndex: 'triggers_project_start', width: 52, align: 'center',
      render: (v, r) => <Switch size="small" checked={v === 1} onChange={c => handleNodeSwitch(r.id, 'triggers_project_start', c)} />,
    },
    { title: '完工', dataIndex: 'triggers_project_finish', width: 52, align: 'center',
      render: (v, r) => <Switch size="small" checked={v === 1} onChange={c => handleNodeSwitch(r.id, 'triggers_project_finish', c)} />,
    },
    { title: '竣工', dataIndex: 'triggers_project_acceptance', width: 52, align: 'center',
      render: (v, r) => <Switch size="small" checked={v === 1} onChange={c => handleNodeSwitch(r.id, 'triggers_project_acceptance', c)} />,
    },
    { title: '人工', dataIndex: 'estimated_labor_cost', width: 64, align: 'right',
      render: (v, r) => <EditableNumber value={v} nodeId={r.id} field="estimated_labor_cost" onSave={handleNodeCellSave} />,
    },
    { title: '材料', dataIndex: 'estimated_material_cost', width: 64, align: 'right',
      render: (v, r) => <EditableNumber value={v} nodeId={r.id} field="estimated_material_cost" onSave={handleNodeCellSave} />,
    },
  ];

  return (
    <div style={{ padding: '8px 0', background: '#fafafa', borderRadius: 4 }}>
      <div style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Button type="dashed" size="small" icon={<PlusOutlined />}
          data-dev="项目类别 > 展开行 > 新增节点 | btn-add-node-inline"
          onClick={() => { addNodeForm.resetFields(); setAddNodeTplId(tplId); }}>
          新增节点
        </Button>
      </div>
      {addNodeTplId === tplId && (
        <Card size="small" style={{ marginBottom: 8 }} data-dev="项目类别 > 展开行 > 新增节点表单 | node:add-form">
          <Form form={addNodeForm} layout="inline" size="small">
            <Form.Item name="name" label="名称" rules={[{ required: true, message: '必填' }]} data-dev="项目类别 > 新增节点 > 名称 | add:name">
              <Input style={{ width: 120 }} />
            </Form.Item>
            <Form.Item name="estimated_days" label="工期" initialValue={7} data-dev="项目类别 > 新增节点 > 工期 | add:days">
              <InputNumber min={0} style={{ width: 70 }} />
            </Form.Item>
            <Form.Item name="is_inspection_needed" label="巡检" valuePropName="checked" getValueFromEvent={v => v ? 1 : 0} data-dev="项目类别 > 新增节点 > 巡检 | add:inspect">
              <Switch size="small" />
            </Form.Item>
            <Form.Item name="is_acceptance_needed" label="验收" valuePropName="checked" getValueFromEvent={v => v ? 1 : 0} data-dev="项目类别 > 新增节点 > 验收 | add:accept">
              <Switch size="small" />
            </Form.Item>
            <Form.Item name="is_signature_needed" label="签字" valuePropName="checked" getValueFromEvent={v => v ? 1 : 0} data-dev="项目类别 > 新增节点 > 签字 | add:sign">
              <Switch size="small" />
            </Form.Item>
            <Form.Item name="triggers_project_start" label="启动项目" valuePropName="checked" getValueFromEvent={v => v ? 1 : 0} data-dev="项目类别 > 新增节点 > 启动项目 | add:triggers">
              <Switch size="small" />
            </Form.Item>
            <Form.Item name="triggers_project_finish" label="结束项目" valuePropName="checked" getValueFromEvent={v => v ? 1 : 0} data-dev="项目类别 > 新增节点 > 结束项目 | add:triggers-finish">
              <Switch size="small" />
            </Form.Item>
            <Form.Item name="triggers_project_acceptance" label="验收项目" valuePropName="checked" getValueFromEvent={v => v ? 1 : 0} data-dev="项目类别 > 新增节点 > 验收项目 | add:triggers-acceptance">
              <Switch size="small" />
            </Form.Item>
            <Form.Item name="estimated_labor_cost" label="人工" data-dev="项目类别 > 新增节点 > 人工 | add:labor">
              <InputNumber min={0} style={{ width: 90 }} />
            </Form.Item>
            <Form.Item name="estimated_material_cost" label="材料" data-dev="项目类别 > 新增节点 > 材料 | add:material">
              <InputNumber min={0} style={{ width: 90 }} />
            </Form.Item>
            <Form.Item>
              <Button type="primary" size="small" onClick={() => handleAddNode(tplId, addNodeForm, setAddNodeTplId, fetchData)}>保存</Button>
            </Form.Item>
            <Form.Item>
              <Button size="small" onClick={() => { setAddNodeTplId(null); addNodeForm.resetFields(); }}>取消</Button>
            </Form.Item>
          </Form>
        </Card>
      )}
      <DraggableTable
        dataSource={nodes}
        columns={nodeColumns}
        rowKey="id"
        size="small"
        loading={loading}
        pagination={false}
        showDragHandle
        onSortEnd={(oldIdx, newIdx) => {
          const reordered = [...nodes];
          const [moved] = reordered.splice(oldIdx, 1);
          reordered.splice(newIdx, 0, moved);
          const updated = reordered.map((n, i) => ({ ...n, sort_order: i + 1 }));
          setNodesMap(prev => ({ ...prev, [tplId]: updated }));
          Promise.all(updated.map(n =>
            request.put(`/category-nodes/${n.id}`, { sort_order: n.sort_order })
          )).catch(() => { message.error('排序失败'); loadNodes(Number(tplId), true); });
        }}
        data-dev="项目类别 > 展开行 > 节点列表 | node:table"
      />
    </div>
  );
}
