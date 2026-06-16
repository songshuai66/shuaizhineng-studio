import React, { useState, useEffect, useMemo } from 'react';
import { Card, Form, Input, Select, Switch, Button, App, Typography, Space, Alert, Tag } from 'antd';
import { ApiOutlined, KeyOutlined, RobotOutlined, CheckCircleOutlined, ReloadOutlined } from '@ant-design/icons';
import request from '../../utils/request';

const { Title, Text, Paragraph } = Typography;

const BUILTIN_PRESETS = [
  { value: 'qwen-vl-max', label: '通义千问 VL Max (阿里云 · 推荐)' },
  { value: 'qwen-vl-plus', label: '通义千问 VL Plus (阿里云 · 性价比)' },
  { value: 'qwen3-vl-plus', label: '通义千问3 VL Plus (阿里云 · 最新)' },
  { value: 'gpt-4o', label: 'GPT-4o (OpenAI)' },
  { value: 'gpt-4o-mini', label: 'GPT-4o Mini (OpenAI)' },
  { value: 'gpt-4-turbo', label: 'GPT-4 Turbo (OpenAI)' },
  { value: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet (via proxy)' },
  { value: 'claude-opus-4-7', label: 'Claude Opus 4 (via proxy)' },
  { value: 'glm-4v', label: 'GLM-4V (智谱)' },
  { value: 'llava:latest', label: 'LLaVA (Ollama 本地)' },
  { value: 'minicpm-v', label: 'MiniCPM-V (Ollama 本地)' },
];

const AIConfig = () => {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [remoteModels, setRemoteModels] = useState([]);
  const [testResult, setTestResult] = useState(null);
  const [customModel, setCustomModel] = useState(false);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const res = await request.get('/ai-config');
      const data = res.data || res;
      if (data && data.api_endpoint) {
        form.setFieldsValue(data);
        if (data.model && !BUILTIN_PRESETS.find(p => p.value === data.model)) {
          setCustomModel(true);
        }
      }
    } catch { /* use defaults */ }
    setLoading(false);
  };

  const handleSave = async (values) => {
    setSaving(true);
    try {
      await request.put('/ai-config', values);
      message.success('保存成功');
      // Auto-fetch models after save
      if (values.api_endpoint) {
        fetchRemoteModels(values.api_endpoint, values.api_key);
      }
    } catch (err) {
      message.error(err?.message || '保存失败');
    }
    setSaving(false);
  };

  const handleTest = async () => {
    const values = form.getFieldsValue();
    if (!values.api_endpoint) { message.warning('请先填写 API 端点'); return; }
    setTesting(true);
    setTestResult(null);
    try {
      const res = await request.post('/ai-config/test', {
        api_endpoint: values.api_endpoint,
        api_key: values.api_key,
        model: values.model,
      });
      if (res.code === 200) {
        setTestResult({ ok: true, msg: res.message || '连接成功' });
        message.success('连接成功');
      } else {
        setTestResult({ ok: false, msg: res.message || '连接失败' });
        message.error(res.message || '连接失败');
      }
    } catch (err) {
      setTestResult({ ok: false, msg: err?.message || '连接失败' });
      message.error('连接失败');
    }
    setTesting(false);
  };

  const fetchRemoteModels = async (apiEndpoint, apiKey) => {
    setFetchingModels(true);
    setRemoteModels([]);
    try {
      const res = await request.post('/ai-config/models', {
        api_endpoint: apiEndpoint,
        api_key: apiKey,
      });
      if (res.code === 200 && res.data?.models?.length > 0) {
        setRemoteModels(res.data.models);
        message.success(`获取到 ${res.data.models.length} 个模型`);
      }
    } catch { /* ignore */ }
    setFetchingModels(false);
  };

  const handleFetchModels = () => {
    const values = form.getFieldsValue();
    if (!values.api_endpoint) { message.warning('请先填写 API 端点'); return; }
    fetchRemoteModels(values.api_endpoint, values.api_key);
  };

  const modelOptions = useMemo(() => {
    const remoteSet = new Set(remoteModels);
    // Built-in presets first, then remote models not already in presets
    const extra = remoteModels
      .filter(m => !BUILTIN_PRESETS.find(p => p.value === m))
      .map(m => ({ value: m, label: `${m} (远程)` }));
    return [...BUILTIN_PRESETS, ...extra];
  }, [remoteModels]);

  return (
    <div style={{ maxWidth: 600 }}>
      <Title level={5} style={{ marginTop: 0 }}>AI 匹配配置</Title>
      <Text type="secondary">配置大模型 API 后，可在批量传图时使用 AI 智能识别产品图片进行匹配。支持所有兼容 OpenAI API 格式的大模型服务。</Text>

      <Card style={{ marginTop: 16 }}>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSave}
          initialValues={{
            api_endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
            api_key: '',
            model: 'qwen-vl-max',
            is_active: false,
            prompt_template: '',
          }}
        >
          <Form.Item
            name="api_endpoint"
            label={<><ApiOutlined style={{ marginRight: 4 }} />API 端点</>}
            rules={[{ required: true, message: '请输入 API 端点' }]}
          >
            <Input placeholder="https://api.openai.com/v1" />
          </Form.Item>

          <Form.Item
            name="api_key"
            label={<><KeyOutlined style={{ marginRight: 4 }} />API Key</>}
          >
            <Input.Password placeholder="sk-..." />
          </Form.Item>

          <Form.Item label={<><RobotOutlined style={{ marginRight: 4 }} />模型</>}>
            <Space orientation="vertical" style={{ width: '100%' }}>
              {!customModel && (
                <>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <Form.Item name="model" noStyle rules={[{ required: true }]}>
                      <Select
                        showSearch
                        placeholder="选择模型"
                        style={{ flex: 1 }}
                        options={modelOptions}
                        filterOption={(input, option) => option.label.toLowerCase().includes(input.toLowerCase())}
                      />
                    </Form.Item>
                    <Button
                      icon={<ReloadOutlined />}
                      loading={fetchingModels}
                      onClick={handleFetchModels}
                      title="从 API 拉取模型列表"
                    >
                      拉取
                    </Button>
                  </div>
                  {remoteModels.length > 0 && (
                    <Text type="secondary" style={{ fontSize: 11 }}>已加载 {remoteModels.length} 个远程模型</Text>
                  )}
                  <Button type="link" size="small" onClick={() => setCustomModel(true)}>
                    使用自定义模型
                  </Button>
                </>
              )}
              {customModel && (
                <>
                  <Form.Item name="model" noStyle rules={[{ required: true, message: '请输入模型名称' }]}>
                    <Input placeholder="输入自定义模型名称" />
                  </Form.Item>
                  <Button type="link" size="small" onClick={() => { setCustomModel(false); form.setFieldValue('model', BUILTIN_PRESETS[0].value); }}>
                    使用预设模型
                  </Button>
                </>
              )}
            </Space>
          </Form.Item>

          <Form.Item
            name="prompt_template"
            label="自定义提示词（可选）"
            extra="支持占位符：{{candidateList}}（候选产品列表）、{{sampleExamples}}（历史匹配示例）。留空使用默认提示词。"
          >
            <Input.TextArea rows={6} placeholder="留空使用默认提示词" />
          </Form.Item>

          <Form.Item name="is_active" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>

          <Space>
            <Button type="primary" htmlType="submit" loading={saving}>
              保存配置
            </Button>
            <Button icon={<CheckCircleOutlined />} onClick={handleTest} loading={testing}>
              测试连接
            </Button>
          </Space>

          {testResult && (
            <Tag color={testResult.ok ? 'green' : 'red'} style={{ marginTop: 8 }}>
              {testResult.msg}
            </Tag>
          )}
        </Form>
      </Card>

      <Alert
        type="info"
        style={{ marginTop: 16 }}
        title="兼容说明"
        description={
          <Paragraph style={{ marginBottom: 0, fontSize: 12 }}>
            支持所有兼容 OpenAI Chat Completions API 格式的大模型服务，包括但不限于：
            OpenAI、Anthropic Claude (via 代理)、阿里云通义千问、智谱 GLM、百度文心一言、
            DeepSeek、Ollama 本地模型、vLLM 等。模型需支持图片输入（Vision）。
          </Paragraph>
        }
      />
    </div>
  );
};

export default AIConfig;
