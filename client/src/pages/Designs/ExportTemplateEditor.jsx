import { useState, useEffect } from 'react';
import { Drawer, Form, Input, Segmented, InputNumber, Switch, message, Tabs, Button, Space, Divider, Typography, Upload } from 'antd';
import { SaveOutlined, EyeOutlined, SettingOutlined, UploadOutlined } from '@ant-design/icons';
import request from '../../utils/request';

const { Text } = Typography;

const DEFAULT_CONFIG = {
  theme: 'luxury-gold',
  cover: { titleFontSize: 34, subtitleFontSize: 11, logoWidth: 48, logoHeight: 16, companyNameFontSize: 9, infoFontSize: 9, showCompanyName: true, showCustomerInfo: true, showDate: true, accentLineWidth: 100, coverTitle: '智能家居方案', coverSubtitle: '全屋智能整装解决方案', companyName: '', coverLogo: '', coverBgImage: '' },
  table: { showImage: true, showModel: true, showBrand: true, showRetailPrice: true, showSalePrice: false, showDiscountPrice: false, showRoom: true, showQuantity: true },
  footer: { showCompanyContact: true, companyContactText: '', showQRCode: true, qrCodeImageId: '', showServicePromise: true, servicePromiseText: '质保期限：2年 · 售后热线：400-xxx-xxxx · 24小时响应', showThanks: true, thanksText: '感谢您选择我们的智能家居解决方案' },
  intro: { heroHeightPercent: 35, showImageName: true },
  pageSequence: [],
  sections: { cover: true, floorPlan: true, fees: true, footer: true },
};

const THEME_PREVIEW = {
  'luxury-gold': { bg: 'linear-gradient(135deg, #0a1628 0%, #162a40 100%)', titleColor: '#f0e6c8', accentColor: '#c9a84c', subtitleColor: 'rgba(240,230,200,0.4)', infoColor: 'rgba(255,255,255,0.25)', companyColor: 'rgba(255,255,255,0.35)', topLineColor: '#c9a84c' },
  'clean-white': { bg: '#ffffff', titleColor: '#1d1d1f', accentColor: '#c9a84c', subtitleColor: '#aeaeb2', infoColor: '#aeaeb2', companyColor: '#86868b', topLineColor: '#c9a84c' },
  'warm-beige': { bg: 'linear-gradient(135deg, #faf7f2 0%, #f5f0e8 100%)', titleColor: '#3d3226', accentColor: '#b4a086', subtitleColor: '#8a7a62', infoColor: '#8a7a62', companyColor: '#8a7a62', topLineColor: '#b4a086' },
  'light-gray': { bg: 'linear-gradient(135deg, #f5f5f7 0%, #e8e8ed 100%)', titleColor: '#1d1d1f', accentColor: '#007AFF', subtitleColor: '#aeaeb2', infoColor: '#aeaeb2', companyColor: '#86868b', topLineColor: '#007AFF' },
};

export default function ExportTemplateEditor({ visible, editId, groupMode, onClose }) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [previewTab, setPreviewTab] = useState('cover');
  const isEditing = !!editId;

  useEffect(() => {
    if (!visible) return;
    if (editId) {
      setLoading(true);
      request.get(`/export-templates/${editId}`).then(res => {
        if (res?.data) {
          const tpl = res.data;
          form.setFieldsValue({ name: tpl.name, description: tpl.description });
          try {
            const parsed = typeof tpl.config === 'string' ? JSON.parse(tpl.config) : (tpl.config || DEFAULT_CONFIG);
            setConfig({ ...DEFAULT_CONFIG, ...parsed, cover: { ...DEFAULT_CONFIG.cover, ...(parsed.cover || {}) }, footer: { ...DEFAULT_CONFIG.footer, ...(parsed.footer || {}) }, table: { ...DEFAULT_CONFIG.table, ...(parsed.table || {}) } });
          } catch { setConfig(DEFAULT_CONFIG); }
        }
      }).catch(() => {}).finally(() => setLoading(false));
    } else {
      form.resetFields();
      setConfig(DEFAULT_CONFIG);
      setLoading(false);
    }
  }, [visible, editId]);

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const payload = { ...values, group_mode: groupMode, config };
      if (isEditing) {
        await request.put(`/export-templates/${editId}`, payload);
        message.success('模板已更新');
      } else {
        await request.post('/export-templates', payload);
        message.success('模板已创建');
      }
      onClose(true);
    } catch (e) { if (e?.errorFields) return; message.error('保存失败'); }
  };

  const updateConfig = (path, value) => {
    setConfig(prev => {
      const next = JSON.parse(JSON.stringify(prev));
      const keys = path.split('.');
      let obj = next;
      for (let i = 0; i < keys.length - 1; i++) {
        if (!obj[keys[i]]) obj[keys[i]] = {};
        obj = obj[keys[i]];
      }
      obj[keys[keys.length - 1]] = value;
      return next;
    });
  };

  const c = config.cover || DEFAULT_CONFIG.cover;
  const f = config.footer || DEFAULT_CONFIG.footer;
  const t = config.table || DEFAULT_CONFIG.table;
  const theme = THEME_PREVIEW[config.theme] || THEME_PREVIEW['luxury-gold'];

  // Cover preview component
  const CoverPreview = () => (
    <div style={{
      width: '100%', aspectRatio: '297/210',
      background: theme.bg, position: 'relative', overflow: 'hidden',
      borderRadius: 8, boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
      display: 'flex', flexDirection: 'column',
    }}>
      <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 3, background: theme.topLineColor }} />

      {/* Logo + Company */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6% 8% 0' }}>
        {c.coverLogo ? (
          <img src={c.coverLogo} alt="Logo" style={{ width: c.logoWidth * 0.7, height: c.logoHeight * 0.7, objectFit: 'contain' }} />
        ) : (
          <div style={{
            width: c.logoWidth * 0.7, height: c.logoHeight * 0.7,
            background: `${theme.accentColor}22`, border: `1px solid ${theme.accentColor}44`,
            borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 9, color: theme.accentColor, fontWeight: 700,
          }}>Logo</div>
        )}
        {c.showCompanyName && <span style={{ fontSize: c.companyNameFontSize * 0.6, color: theme.companyColor, letterSpacing: 1 }}>{c.companyName || '公司名称'}</span>}
      </div>

      {/* Title center */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 10%' }}>
        <div style={{ fontSize: c.titleFontSize * 0.6, fontWeight: 700, color: theme.titleColor, letterSpacing: 3, textAlign: 'center' }}>{c.coverTitle || '智能家居方案'}</div>
        <div style={{ width: c.accentLineWidth * 0.6, height: 2, background: theme.accentColor, margin: '3% 0' }} />
        <div style={{ fontSize: c.subtitleFontSize * 0.6, color: theme.subtitleColor, letterSpacing: 2 }}>{c.coverSubtitle || ''}</div>
      </div>

      {/* Bottom info line: client info + scheme name on left, date on right */}
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 8% 5%', fontSize: c.infoFontSize * 0.55, color: theme.infoColor }}>
        <span>{c.showCustomerInfo ? '张三 · 翡翠湾 128㎡ · 客户方案名称' : '客户方案名称'}</span>
        {c.showDate && <span>{new Date().toLocaleDateString()}</span>}
      </div>

      {/* Corner decoration */}
      <div style={{ position: 'absolute', bottom: 0, right: 0, width: '15%', height: '25%', borderLeft: `1px solid ${theme.accentColor}22`, borderTop: `1px solid ${theme.accentColor}22` }} />
    </div>
  );

  // Footer preview
  const FooterPreview = () => (
    <div style={{
      width: '100%', aspectRatio: '297/210',
      background: theme.bg, position: 'relative', overflow: 'hidden',
      borderRadius: 8, boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '10%',
    }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: theme.titleColor, marginBottom: 16 }}>感谢选择</div>
      {f.showCompanyContact && <div style={{ fontSize: 9, color: theme.subtitleColor, marginBottom: 8 }}>{c.companyName || '公司名称'}</div>}
      {f.showQRCode && <div style={{ width: 50, height: 50, background: `${theme.accentColor}22`, borderRadius: 8, marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, color: theme.accentColor }}>QR</div>}
      {f.showServicePromise && <div style={{ fontSize: 7, color: theme.subtitleColor, textAlign: 'center', maxWidth: '80%', marginBottom: 8 }}>{f.servicePromiseText}</div>}
      {f.showThanks && <div style={{ fontSize: 8, color: theme.subtitleColor }}>{f.thanksText}</div>}
    </div>
  );

  return (
    <Drawer
      title={isEditing ? `编辑模板：${form.getFieldValue('name') || ''}` : '新建模板'}
      open={visible}
      onClose={() => onClose(false)}
      width="90%"
      destroyOnHidden
      extra={
        <Space>
          <Button icon={<EyeOutlined />} onClick={() => setPreviewTab('cover')}
            type={previewTab === 'cover' ? 'primary' : 'default'}>封面预览</Button>
          <Button icon={<EyeOutlined />} onClick={() => setPreviewTab('footer')}
            type={previewTab === 'footer' ? 'primary' : 'default'}>封底预览</Button>
          <Button type="primary" icon={<SaveOutlined />} onClick={handleSave} loading={loading}>保存模板</Button>
        </Space>
      }
    >
      <div style={{ display: 'flex', gap: 24, height: '100%' }}>
        {/* LEFT: Settings */}
        <div style={{ flex: 1, overflow: 'auto', paddingRight: 8 }}>
          <Form form={form} layout="vertical" style={{ marginBottom: 16 }}>
            <Form.Item name="name" label="模板名称" rules={[{ required: true, message: '请输入' }]}>
              <Input placeholder="如：标准方案模板" />
            </Form.Item>
            <Form.Item name="description" label="描述">
              <Input.TextArea rows={2} placeholder="模板用途说明" />
            </Form.Item>
          </Form>

          <Tabs items={[
            {
              key: 'cover',
              label: <span><SettingOutlined /> 封面</span>,
              children: (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div>
                    <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 4 }}>主题</Text>
                    <Segmented value={config.theme} onChange={v => updateConfig('theme', v)}
                      options={[
                        { label: '奢华金黑', value: 'luxury-gold' },
                        { label: '极简白底', value: 'clean-white' },
                        { label: '温暖米色', value: 'warm-beige' },
                        { label: '轻奢灰调', value: 'light-gray' },
                      ]} />
                  </div>

                  <Divider style={{ margin: '4px 0' }}>尺寸</Divider>
                  <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                    <div>
                      <Text type="secondary" style={{ fontSize: 11 }}>标题字号</Text>
                      <InputNumber size="small" min={18} max={60} value={c.titleFontSize} onChange={v => updateConfig('cover.titleFontSize', v)} addonAfter="px" style={{ width: 110 }} />
                    </div>
                    <div>
                      <Text type="secondary" style={{ fontSize: 11 }}>副标题字号</Text>
                      <InputNumber size="small" min={8} max={24} value={c.subtitleFontSize} onChange={v => updateConfig('cover.subtitleFontSize', v)} addonAfter="px" style={{ width: 110 }} />
                    </div>
                    <div>
                      <Text type="secondary" style={{ fontSize: 11 }}>公司名字号</Text>
                      <InputNumber size="small" min={6} max={18} value={c.companyNameFontSize} onChange={v => updateConfig('cover.companyNameFontSize', v)} addonAfter="px" style={{ width: 110 }} />
                    </div>
                    <div>
                      <Text type="secondary" style={{ fontSize: 11 }}>信息字号</Text>
                      <InputNumber size="small" min={6} max={16} value={c.infoFontSize} onChange={v => updateConfig('cover.infoFontSize', v)} addonAfter="px" style={{ width: 110 }} />
                    </div>
                    <div>
                      <Text type="secondary" style={{ fontSize: 11 }}>Logo 宽</Text>
                      <InputNumber size="small" min={24} max={200} value={c.logoWidth} onChange={v => updateConfig('cover.logoWidth', v)} addonAfter="px" style={{ width: 100 }} />
                    </div>
                    <div>
                      <Text type="secondary" style={{ fontSize: 11 }}>分隔线宽</Text>
                      <InputNumber size="small" min={40} max={200} value={c.accentLineWidth} onChange={v => updateConfig('cover.accentLineWidth', v)} addonAfter="px" style={{ width: 100 }} />
                    </div>
                  </div>

                  <Divider style={{ margin: '4px 0' }}>文字内容</Divider>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div>
                      <Text type="secondary" style={{ fontSize: 11 }}>封面主标题</Text>
                      <Input size="small" value={c.coverTitle || ''}
                        onChange={e => updateConfig('cover.coverTitle', e.target.value)}
                        placeholder="智能家居方案" />
                    </div>
                    <div>
                      <Text type="secondary" style={{ fontSize: 11 }}>封面副标题</Text>
                      <Input size="small" value={c.coverSubtitle || ''}
                        onChange={e => updateConfig('cover.coverSubtitle', e.target.value)}
                        placeholder="全屋智能整装解决方案" />
                    </div>
                    <div>
                      <Text type="secondary" style={{ fontSize: 11 }}>公司名称</Text>
                      <Input size="small" value={c.companyName || ''}
                        onChange={e => updateConfig('cover.companyName', e.target.value)}
                        placeholder="XX智能科技有限公司" />
                    </div>
                    <div>
                      <Text type="secondary" style={{ fontSize: 11 }}>Logo 图片 URL</Text>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <Input size="small" value={c.coverLogo || ''}
                          onChange={e => updateConfig('cover.coverLogo', e.target.value)}
                          placeholder="https://... 或上传" style={{ flex: 1 }} />
                        <Upload
                          showUploadList={false}
                          customRequest={async ({ file, onSuccess }) => {
                            const fd = new FormData(); fd.append('file', file);
                            try {
                              const res = await request.post('/designs/upload-plan', fd, { headers: { 'Content-Type': undefined } });
                              const url = (res.data || res).data?.url || (res.data || res).url || '';
                              updateConfig('cover.coverLogo', url); message.success('上传成功'); onSuccess();
                            } catch { message.error('上传失败'); }
                          }}
                        >
                          <Button size="small" icon={<UploadOutlined />}>上传</Button>
                        </Upload>
                      </div>
                      {c.coverLogo && (
                        <div style={{ marginTop: 4, width: 80, height: 32, borderRadius: 4, overflow: 'hidden', border: '1px solid #f0f0f0' }}>
                          <img src={c.coverLogo} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        </div>
                      )}
                    </div>
                    <div>
                      <Text type="secondary" style={{ fontSize: 11 }}>封面背景图 URL</Text>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <Input size="small" value={c.coverBgImage || ''}
                          onChange={e => updateConfig('cover.coverBgImage', e.target.value)}
                          placeholder="https://... 16:9比例最佳" style={{ flex: 1 }} />
                        <Upload
                          showUploadList={false}
                          customRequest={async ({ file, onSuccess }) => {
                            const fd = new FormData(); fd.append('file', file);
                            try {
                              const res = await request.post('/designs/upload-plan', fd, { headers: { 'Content-Type': undefined } });
                              const url = (res.data || res).data?.url || (res.data || res).url || '';
                              updateConfig('cover.coverBgImage', url); message.success('上传成功'); onSuccess();
                            } catch { message.error('上传失败'); }
                          }}
                        >
                          <Button size="small" icon={<UploadOutlined />}>上传</Button>
                        </Upload>
                      </div>
                      {c.coverBgImage && (
                        <div style={{ marginTop: 4, width: '100%', height: 48, borderRadius: 4, overflow: 'hidden', border: '1px solid #f0f0f0' }}>
                          <img src={c.coverBgImage} alt="背景图" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                      )}
                    </div>
                  </div>

                  <Divider style={{ margin: '4px 0' }}>显示开关</Divider>
                  <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                    <div>公司名 <Switch size="small" checked={c.showCompanyName} onChange={v => updateConfig('cover.showCompanyName', v)} /></div>
                    <div>客户信息 <Switch size="small" checked={c.showCustomerInfo} onChange={v => updateConfig('cover.showCustomerInfo', v)} /></div>
                    <div>日期 <Switch size="small" checked={c.showDate} onChange={v => updateConfig('cover.showDate', v)} /></div>
                  </div>
                </div>
              ),
            },
            {
              key: 'footer',
              label: <span><SettingOutlined /> 封底</span>,
              children: (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                    <div>公司联系方式 <Switch size="small" checked={f.showCompanyContact} onChange={v => updateConfig('footer.showCompanyContact', v)} /></div>
                    <div>二维码 <Switch size="small" checked={f.showQRCode} onChange={v => updateConfig('footer.showQRCode', v)} /></div>
                    <div>服务承诺 <Switch size="small" checked={f.showServicePromise} onChange={v => updateConfig('footer.showServicePromise', v)} /></div>
                    <div>致谢语 <Switch size="small" checked={f.showThanks} onChange={v => updateConfig('footer.showThanks', v)} /></div>
                  </div>

                  {f.showServicePromise && (
                    <div>
                      <Text type="secondary" style={{ fontSize: 11, display: 'block', marginBottom: 4 }}>服务承诺文案</Text>
                      <Input.TextArea size="small" rows={2} value={f.servicePromiseText}
                        onChange={e => updateConfig('footer.servicePromiseText', e.target.value)}
                        placeholder="质保期限：2年 · 售后热线：400-xxx-xxxx · 24小时响应" />
                    </div>
                  )}
                  {f.showThanks && (
                    <div>
                      <Text type="secondary" style={{ fontSize: 11, display: 'block', marginBottom: 4 }}>致谢语文案</Text>
                      <Input.TextArea size="small" rows={2} value={f.thanksText}
                        onChange={e => updateConfig('footer.thanksText', e.target.value)}
                        placeholder="感谢您选择我们的智能家居解决方案" />
                    </div>
                  )}
                  {f.showCompanyContact && (
                    <div>
                      <Text type="secondary" style={{ fontSize: 11, display: 'block', marginBottom: 4 }}>联系方式文案</Text>
                      <Input.TextArea size="small" rows={2} value={f.companyContactText}
                        onChange={e => updateConfig('footer.companyContactText', e.target.value)}
                        placeholder="电话：xxx · 地址：xxx · 官网：xxx" />
                    </div>
                  )}
                </div>
              ),
            },
            {
              key: 'table',
              label: <span><SettingOutlined /> 表格</span>,
              children: (
                <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                  {[
                    ['showImage', '产品图片'], ['showModel', '型号'], ['showBrand', '品牌'],
                    ['showRetailPrice', '零售价'], ['showSalePrice', '售价'], ['showDiscountPrice', '优惠价'],
                    ['showRoom', '房间'], ['showQuantity', '数量'],
                  ].map(([key, label]) => (
                    <div key={key}>{label} <Switch size="small" checked={t[key]} onChange={v => updateConfig(`table.${key}`, v)} /></div>
                  ))}
                </div>
              ),
            },
          ]} />
        </div>

        {/* RIGHT: Preview */}
        <div style={{ width: 380, flexShrink: 0, position: 'sticky', top: 0, alignSelf: 'flex-start' }}>
          <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8, textAlign: 'center' }}>
            {previewTab === 'cover' ? '封面预览' : '封底预览'}
          </Text>
          {previewTab === 'cover' ? <CoverPreview /> : <FooterPreview />}
          <Text type="secondary" style={{ fontSize: 10, display: 'block', marginTop: 8, textAlign: 'center' }}>
            预览按实际比例缩小，效果仅供参考
          </Text>
        </div>
      </div>
    </Drawer>
  );
}
