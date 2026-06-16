import React, { useState } from 'react';
import { Select, Modal, Form, Input, Slider, Segmented, Collapse, Button, Tag, Empty, Popconfirm } from 'antd';
import { PlusOutlined, DeleteOutlined, BulbOutlined, WifiOutlined } from '@ant-design/icons';

const { Panel } = Collapse;

const COLOR_PRESETS = ['#ffc800', '#ff6b35', '#ff2d55', '#007AFF', '#34c759', '#af52de', '#5ac8fa', '#ff9500'];

export default function ModelLibrary({
  models = [],
  categories = [],
  onAddModel, onDeleteModel, onAssociate,
}) {
  const [createVisible, setCreateVisible] = useState(false);
  const [modelType, setModelType] = useState('light');
  const [colorMode, setColorMode] = useState('solid');
  const [shapeType, setShapeType] = useState('circle');
  const [colorSeq, setColorSeq] = useState(['#ffc800', '#ff6b35']);
  const [transitionMode, setTransitionMode] = useState('smooth');
  const [form] = Form.useForm();

  const lightModels = models.filter(m => m.model_type === 'light');
  const networkModels = models.filter(m => m.model_type === 'network');

  const handleCreate = async () => {
    try {
      const values = await form.validateFields();
      const params = modelType === 'light' ? {
        color: values.color || '#ffc800',
        radius: values.radius || 80,
        intensity: values.intensity || 70,
        colorMode,
        shape: values.shape || 'circle',
        gradientEnd: colorMode === 'gradient' ? values.gradientEnd : undefined,
        colorSequence: colorMode === 'magic' ? colorSeq : undefined,
        transitionMode: colorMode === 'magic' ? transitionMode : undefined,
        transitionSpeed: colorMode === 'magic' ? values.transitionSpeed : undefined,
        edgeWidth: ['polygon', 'lshape', 'arc', 'free'].includes(values.shape) ? values.edgeWidth : undefined,
        cornerRadius: ['polygon', 'lshape', 'arc', 'free'].includes(values.shape) ? values.cornerRadius : undefined,
      } : {
        coverage: values.coverage || 60,
        attenuation: values.attenuation || 40,
        band: values.band || 'dual',
        deviceType: values.deviceType || 'router',
      };
      await onAddModel({
        name: values.name,
        model_type: modelType,
        shape: values.shape || 'circle',
        params,
        category_id: values.category_id || null,
      });
      setCreateVisible(false);
      form.resetFields();
      setColorMode('solid');
      setShapeType('circle');
      setColorSeq(['#ffc800', '#ff6b35']);
    } catch {}
  };

  const openCreate = (type) => {
    setModelType(type);
    setColorMode('solid');
    setShapeType(type === 'light' ? 'circle' : undefined);
    setColorSeq(['#ffc800', '#ff6b35']);
    form.resetFields();
    form.setFieldsValue({
      shape: type === 'light' ? 'circle' : undefined,
      color: '#ffc800',
      radius: 80, intensity: 70,
      coverage: 60, attenuation: 40,
      deviceType: 'router', band: 'dual',
    });
    setCreateVisible(true);
  };

  const addColorToSeq = () => {
    if (colorSeq.length < 8) {
      setColorSeq([...colorSeq, COLOR_PRESETS[colorSeq.length % COLOR_PRESETS.length]]);
    }
  };

  const removeColorFromSeq = (idx) => {
    if (colorSeq.length > 2) {
      setColorSeq(colorSeq.filter((_, i) => i !== idx));
    }
  };

  const lightPreviewStyle = (m) => {
    const p = m.params || {};
    const clr = p.color || '#ffc800';
    if (p.colorMode === 'magic' && p.colorSequence?.length) {
      const stops = p.colorSequence.map((c, i) => `${c} ${(i / (p.colorSequence.length - 1)) * 100}%`).join(', ');
      return { background: `linear-gradient(90deg, ${stops})`, borderRadius: 4 };
    }
    if (m.shape === 'circle') return { background: `radial-gradient(circle, ${clr} 0%, ${clr}22 60%, transparent 80%)`, borderRadius: '50%' };
    if (m.shape === 'line') return { background: `linear-gradient(90deg, transparent, ${clr}88, ${clr}, ${clr}88, transparent)`, borderRadius: 2 };
    return { background: `linear-gradient(90deg, ${clr}22, ${clr}88, ${clr}22)`, borderRadius: 3 };
  };

  return (
    <div data-dev="设计方案 > 模型库 | model_library">
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
        <span style={{ fontWeight: 600, fontSize: 13 }}>模型库</span>
        <Button size="small" icon={<BulbOutlined />} onClick={() => openCreate('light')}
          style={{ borderColor: '#ffc800', color: '#b8860b' }}>灯光</Button>
        <Button size="small" icon={<WifiOutlined />} onClick={() => openCreate('network')}
          style={{ borderColor: '#007AFF', color: '#007AFF' }}>网络</Button>
      </div>

      <Collapse ghost size="small" defaultActiveKey={['light', 'network']}
        style={{ background: 'transparent' }}>
        <Panel header={<span><BulbOutlined style={{ color: '#ffc800', marginRight: 6 }} />灯光模型 ({lightModels.length})</span>} key="light">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {lightModels.map(m => (
              <div key={m.id} style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '6px 8px', background: '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0',
              }}>
                <div style={{
                  width: 36, height: 36, flexShrink: 0, ...lightPreviewStyle(m),
                }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</div>
                  <div style={{ fontSize: 10, color: '#86868b' }}>
                    {m.params?.colorMode === 'magic' ? '幻彩' : m.params?.colorMode === 'gradient' ? '渐变' : '单色'}
                    {' · '}{m.shape === 'circle' ? '圆形' : m.shape === 'rect' ? '长方形' : m.shape === 'line' ? '线型' : m.shape}
                  </div>
                </div>
                <Select size="small" style={{ width: 90, fontSize: 10 }}
                  placeholder="关联分类" value={m.category_id || undefined}
                  onChange={v => onAssociate(m.id, v)} allowClear
                  options={categories.map(c => ({ label: c.name, value: c.id }))} />
                <Popconfirm title="确认删除?" onConfirm={() => onDeleteModel(m.id)}>
                  <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                </Popconfirm>
              </div>
            ))}
            {lightModels.length === 0 && <Empty description="暂无灯光模型" image={Empty.PRESENTED_IMAGE_SIMPLE} />}
          </div>
        </Panel>

        <Panel header={<span><WifiOutlined style={{ color: '#007AFF', marginRight: 6 }} />网络模型 ({networkModels.length})</span>} key="network">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {networkModels.map(m => (
              <div key={m.id} style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '6px 8px', background: '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0',
              }}>
                <div style={{
                  width: 36, height: 36, flexShrink: 0,
                  background: 'radial-gradient(circle, #007AFF 10%, #007AFF22 40%, transparent 70%)',
                  borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 16,
                }}>📶</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</div>
                  <div style={{ fontSize: 10, color: '#86868b' }}>
                    {m.params?.deviceType === 'ap' ? 'AP面板' : m.params?.deviceType === 'switch' ? '交换机' : '路由器'}
                    {' · '}{m.params?.band === '5g' ? '5GHz' : m.params?.band === '2.4g' ? '2.4GHz' : '双频'}
                  </div>
                </div>
                <Select size="small" style={{ width: 90, fontSize: 10 }}
                  placeholder="关联分类" value={m.category_id || undefined}
                  onChange={v => onAssociate(m.id, v)} allowClear
                  options={categories.map(c => ({ label: c.name, value: c.id }))} />
                <Popconfirm title="确认删除?" onConfirm={() => onDeleteModel(m.id)}>
                  <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                </Popconfirm>
              </div>
            ))}
            {networkModels.length === 0 && <Empty description="暂无网络模型" image={Empty.PRESENTED_IMAGE_SIMPLE} />}
          </div>
        </Panel>
      </Collapse>

      <Modal
        title={modelType === 'light' ? '✨ 新建灯光模型' : '新建网络模型'}
        open={createVisible}
        onOk={handleCreate}
        onCancel={() => setCreateVisible(false)}
        okText="创建" cancelText="取消"
        width={520}
      >
        <Form form={form} layout="vertical" size="small">
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder={modelType === 'light' ? '如：简灯暖光' : '如：WiFi 6 AP面板'} />
          </Form.Item>

          {modelType === 'light' ? (
            <>
              <Form.Item label="色彩模式">
                <Segmented value={colorMode} onChange={setColorMode}
                  options={[
                    { label: '单色', value: 'solid' },
                    { label: '渐变', value: 'gradient' },
                    { label: '幻彩', value: 'magic' },
                  ]} />
              </Form.Item>

              {colorMode === 'solid' && (
                <Form.Item name="color" label="颜色">
                  <Input type="color" style={{ width: 40, height: 30, padding: 2 }} />
                </Form.Item>
              )}

              {colorMode === 'gradient' && (
                <>
                  <Form.Item name="color" label="起始色">
                    <Input type="color" style={{ width: 40, height: 30, padding: 2 }} />
                  </Form.Item>
                  <Form.Item name="gradientEnd" label="结束色">
                    <Input type="color" style={{ width: 40, height: 30, padding: 2 }} />
                  </Form.Item>
                </>
              )}

              {colorMode === 'magic' && (
                <>
                  <Form.Item label="颜色序列（最多8色）">
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 }}>
                      {colorSeq.map((c, i) => (
                        <Tag key={i} color={c} closable={colorSeq.length > 2}
                          onClose={() => removeColorFromSeq(i)}
                          style={{ cursor: 'pointer' }}>
                          {c}
                        </Tag>
                      ))}
                      {colorSeq.length < 8 && (
                        <Button size="small" type="dashed" icon={<PlusOutlined />} onClick={addColorToSeq} />
                      )}
                    </div>
                  </Form.Item>
                  <Form.Item label="过渡模式">
                    <Segmented value={transitionMode} onChange={setTransitionMode}
                      options={[
                        { label: '平滑渐变', value: 'smooth' },
                        { label: '阶梯跳变', value: 'step' },
                        { label: '呼吸切换', value: 'breathe' },
                      ]} />
                  </Form.Item>
                  <Form.Item name="transitionSpeed" label="变化速度">
                    <Slider min={1} max={10} marks={{ 1: '1s', 5: '5s', 10: '10s' }} />
                  </Form.Item>
                </>
              )}

              <Form.Item name="shape" label="光效形状">
                <Segmented value={shapeType} onChange={v => { setShapeType(v); form.setFieldsValue({ shape: v }); }}
                  options={[
                    { label: '圆形', value: 'circle' },
                    { label: '长方形', value: 'rect' },
                    { label: '线型', value: 'line' },
                    { label: '多边形', value: 'polygon' },
                    { label: 'L型', value: 'lshape' },
                    { label: '弧形', value: 'arc' },
                    { label: '自由', value: 'free' },
                  ]} />
              </Form.Item>

              {['polygon', 'lshape', 'arc', 'free'].includes(shapeType) && (
                <>
                  <Form.Item name="edgeWidth" label="边距宽度">
                    <Slider min={2} max={40} marks={{ 2: '2px', 20: '20px', 40: '40px' }} />
                  </Form.Item>
                  <Form.Item name="cornerRadius" label="拐角半径">
                    <Slider min={0} max={20} marks={{ 0: '0', 10: '10', 20: '20' }} />
                  </Form.Item>
                </>
              )}

              <Form.Item name="radius" label="半径 (px)">
                <Slider min={20} max={300} marks={{ 20: '20', 150: '150', 300: '300' }} />
              </Form.Item>
              <Form.Item name="intensity" label="强度">
                <Slider min={10} max={100} marks={{ 10: '10%', 50: '50%', 100: '100%' }} />
              </Form.Item>
            </>
          ) : (
            <>
              <Form.Item name="deviceType" label="设备类型">
                <Segmented
                  options={[
                    { label: '路由器', value: 'router' },
                    { label: 'AP面板', value: 'ap' },
                    { label: '交换机', value: 'switch' },
                  ]} />
              </Form.Item>
              <Form.Item name="coverage" label="覆盖半径 (px)">
                <Slider min={20} max={300} marks={{ 20: '20', 150: '150', 300: '300' }} />
              </Form.Item>
              <Form.Item name="attenuation" label="穿墙衰减">
                <Slider min={10} max={90} marks={{ 10: '10%', 50: '50%', 90: '90%' }} />
              </Form.Item>
              <Form.Item name="band" label="频段">
                <Segmented
                  options={[
                    { label: '双频', value: 'dual' },
                    { label: '2.4G', value: '2.4g' },
                    { label: '5G', value: '5g' },
                  ]} />
              </Form.Item>
            </>
          )}

          <Form.Item name="category_id" label="关联分类">
            <Select allowClear placeholder="选择产品分类（可选）" style={{ width: '100%' }}
              options={categories.map(c => ({ label: c.name, value: c.id }))} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
