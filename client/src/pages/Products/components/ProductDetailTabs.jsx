import React from 'react';
import { Form, Input, Row, Col } from 'antd';

const tabStyle = { gutter: [24, 0] };

export default function ProductDetailTabs() {
  return [
    {
      key: 'specs',
      label: '规格与包装',
      children: (
        <Row {...tabStyle}>
          <Col span={24}>
            <Form.Item name="specs" label="规格参数">
              <Input.TextArea rows={6} placeholder={'请输入规格参数，例如：\n尺寸: 86×86×35mm\n重量: 200g\n颜色: 白色\n外壳材质: PC阻燃'} />
            </Form.Item>
          </Col>
          <Col span={24}>
            <Form.Item name="packaging" label="包装信息">
              <Input.TextArea rows={3} placeholder="请输入包装信息" />
            </Form.Item>
          </Col>
        </Row>
      ),
    },
    {
      key: 'warranty',
      label: '售后保障',
      children: (
        <Row {...tabStyle}>
          <Col span={24}>
            <Form.Item name="warranty" label="售后保障">
              <Input.TextArea rows={6} placeholder={'请输入售后保障信息，例如：\n保修期限: 2年\n保修范围: 非人为损坏\n售后电话: 400-xxx-xxxx\n退换政策: 7天无理由退换'} />
            </Form.Item>
          </Col>
        </Row>
      ),
    },
    {
      key: 'notes',
      label: '说明信息',
      children: (
        <Row {...tabStyle}>
          <Col span={24}>
            <Form.Item name="description" label="描述">
              <Input.TextArea rows={3} placeholder="请输入产品描述" showCount maxLength={200} />
            </Form.Item>
          </Col>
          <Col span={24}>
            <Form.Item name="blueprint_plan" label="预留方案">
              <Input.TextArea rows={3} placeholder="请输入预留方案说明" showCount maxLength={500} />
            </Form.Item>
          </Col>
          <Col span={24}>
            <Form.Item name="wiring_plan" label="布线方案">
              <Input.TextArea rows={3} placeholder="请输入布线方案说明" showCount maxLength={500} />
            </Form.Item>
          </Col>
        </Row>
      ),
    },
  ];
}
