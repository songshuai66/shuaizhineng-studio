import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Radio, Checkbox, Select, Button, Space, Typography, Spin, message, Divider, Input, Upload, Segmented, Modal } from 'antd';
import { ArrowLeftOutlined, DeleteOutlined, ExportOutlined, UploadOutlined, HolderOutlined, UpOutlined, DownOutlined, SaveOutlined, PlusCircleOutlined } from '@ant-design/icons';
import PageSequencer from './components/PageSequencer';
import request from '../../utils/request';
import {
  computePricing, generatePreviewHTML, exportExcelFile, exportPDFFile,
} from './ExportPreviewUtils';
import { EXPORT_STYLES } from './constants';

const { Text, Title } = Typography;

export default function ExportPreview() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [design, setDesign] = useState(null);
  const [htmlContent, setHtmlContent] = useState('');

  // 设置状态
  const [format, setFormat] = useState('pdf');
  const [paperSize, setPaperSize] = useState('a3');
  const [themeKey, setThemeKey] = useState('luxury-gold');
  const [hideModel, setHideModel] = useState(false);
  const [groupBy, setGroupBy] = useState('room');
  const [includeCover, setIncludeCover] = useState(true);
  const [includeIntroPages, setIncludeIntroPages] = useState(true);
  const [hideCustomerInfo, setHideCustomerInfo] = useState(false);
  const [discountPercent, setDiscountPercent] = useState(100);
  const [coverLogo, setCoverLogo] = useState('');
  const [coverBgImage, setCoverBgImage] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [coverSubtitle, setCoverSubtitle] = useState('');
  const [coverTitle, setCoverTitle] = useState('');
  const [hideCompanyName, setHideCompanyName] = useState(false);
  const [showCompanyContact, setShowCompanyContact] = useState(true);
  const [showQRCode, setShowQRCode] = useState(true);
  const [showServicePromise, setShowServicePromise] = useState(true);
  const [showThanks, setShowThanks] = useState(true);
  const [introImages, setIntroImages] = useState([]);
  const [schemeName, setSchemeName] = useState('');

  // 模板状态
  const [templates, setTemplates] = useState([]);
  const [currentTemplateId, setCurrentTemplateId] = useState(null);
  const [currentTemplateName, setCurrentTemplateName] = useState('');
  const [pageSequence, setPageSequence] = useState([]);


  // 加载方案数据
  useEffect(() => {
    if (!id) return;
    setLoading(true);
    request.get(`/designs/${id}`)
      .then(res => {
        if (res?.code === 200 && res.data) {
          const d = res.data;
          const items = d.items_parsed || [];
          const quoteFees = d.quote_fees || [];
          setDesign({ ...d, items, quoteFees });
          setCoverTitle(d.title || '');
          setSchemeName(d.title || '');
          setDiscountPercent(d.discount_percent ?? 100);
          setHideModel(!!d.hide_model);
        } else {
          message.error('方案不存在');
        }
      })
      .catch(() => { message.error('加载失败'); })
      .finally(() => setLoading(false));
  }, [id]);

  // 衍生数据
  const productItems = useMemo(() => {
    if (!design) return [];
    return design.items.filter(i => !i._rowType || i._rowType === 'product');
  }, [design]);

  const fees = useMemo(() => {
    if (!design) return [];
    return (design.quoteFees || []).map((f, i) => ({ ...f, key: f.id || i }));
  }, [design]);

  const customerInfo = useMemo(() => {
    if (!design) return {};
    return {
      name: design.customer_name || '',
      phone: design.customer_phone || '',
      community: design.address || '',
      house_area: design.house_area || '',
    };
  }, [design]);

  const pricing = useMemo(() =>
    computePricing(productItems, fees, discountPercent),
  [productItems, fees, discountPercent]);

  const groupNames = useMemo(() => {
    const grouped = {};
    productItems.forEach(item => {
      const key = groupBy === 'room' ? (item.room || '未分配') :
                  groupBy === 'category' ? (item.category_name || '未分类') : '全部';
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(item);
    });
    return Object.keys(grouped);
  }, [productItems, groupBy]);

  const settings = useMemo(() => ({
    groupBy, includeCover, includeIntroPages,
    hideCustomerInfo, hideModel, paperSize,
    discountPercent, installFeeMode: design?.installFeeMode || 'off',
    coverLogo, coverBgImage, companyName, coverSubtitle,
    themeKey, coverTitle, hideCompanyName,
    showCompanyContact, showQRCode, showServicePromise, showThanks,
    schemeName,
  }), [
    groupBy, includeCover, includeIntroPages,
    hideCustomerInfo, hideModel, paperSize, discountPercent,
    coverLogo, coverBgImage, companyName, coverSubtitle,
    themeKey, coverTitle, hideCompanyName,
    showCompanyContact, showQRCode, showServicePromise, showThanks,
    schemeName, design?.installFeeMode,
  ]);

  // 生成预览 HTML
  const regeneratePreview = useCallback(() => {
    if (!design || productItems.length === 0) { setHtmlContent(''); return; }
    try {
      const html = generatePreviewHTML(productItems, fees, settings, pricing, customerInfo, introImages);
      setHtmlContent(html);
    } catch { /* 预览生成失败 */ }
  }, [design, productItems, fees, settings, pricing, customerInfo, introImages]);

  useEffect(() => { regeneratePreview(); }, [regeneratePreview]);

  // 加载导出模板
  const loadTemplate = useCallback((tpl) => {
    setCurrentTemplateId(tpl.id);
    setCurrentTemplateName(tpl.name);
    try {
      const cfg = typeof tpl.config === 'string' ? JSON.parse(tpl.config) : tpl.config;
      if (cfg.paperSize) setPaperSize(cfg.paperSize);
      if (cfg.theme) setThemeKey(cfg.theme);
      if (cfg.groupBy) setGroupBy(cfg.groupBy);
      if (cfg.discountPercent != null) setDiscountPercent(cfg.discountPercent);
      if (cfg.cover) {
        if (cfg.cover.coverLogo) setCoverLogo(cfg.cover.coverLogo);
        if (cfg.cover.coverBgImage) setCoverBgImage(cfg.cover.coverBgImage);
        if (cfg.cover.companyName) setCompanyName(cfg.cover.companyName);
        if (cfg.cover.coverSubtitle) setCoverSubtitle(cfg.cover.coverSubtitle);
        if (cfg.cover.coverTitle) setCoverTitle(cfg.cover.coverTitle);
        if (cfg.cover.hideCompanyName != null) setHideCompanyName(cfg.cover.hideCompanyName);
      }
      if (cfg.table) {
        if (cfg.table.hideModel != null) setHideModel(cfg.table.hideModel);
      }
      if (cfg.footer) {
        if (cfg.footer.showCompanyContact != null) setShowCompanyContact(cfg.footer.showCompanyContact);
        if (cfg.footer.showQRCode != null) setShowQRCode(cfg.footer.showQRCode);
        if (cfg.footer.showServicePromise != null) setShowServicePromise(cfg.footer.showServicePromise);
        if (cfg.footer.showThanks != null) setShowThanks(cfg.footer.showThanks);
      }
      if (cfg.sections) {
        if (cfg.sections.cover != null) setIncludeCover(cfg.sections.cover);
        if (cfg.sections.introPages != null) setIncludeIntroPages(cfg.sections.introPages);
        if (cfg.sections.hideCustomerInfo != null) setHideCustomerInfo(cfg.sections.hideCustomerInfo);
      }
      if (cfg.pageSequence) setPageSequence(cfg.pageSequence);
    } catch { /* ignore */ }
  }, []);

  // 构建设置快照用于保存模板
  const buildTemplateConfig = useCallback(() => ({
    theme: themeKey,
    groupBy,
    paperSize,
    discountPercent,
    cover: { coverLogo, coverBgImage, companyName, coverSubtitle, coverTitle, hideCompanyName },
    table: { hideModel },
    footer: { showCompanyContact, showQRCode, showServicePromise, showThanks },
    pageSequence,
    sections: { cover: includeCover, introPages: includeIntroPages, hideCustomerInfo },
  }), [themeKey, groupBy, paperSize, discountPercent, coverLogo, coverBgImage, companyName, coverSubtitle, coverTitle, hideCompanyName,
      hideModel, showCompanyContact, showQRCode, showServicePromise, showThanks,
      pageSequence, includeCover, includeIntroPages, hideCustomerInfo]);

  // 加载模板列表
  useEffect(() => {
    request.get('/export-templates', { params: { group_mode: groupBy } }).then(res => {
      const list = res.data?.list || [];
      setTemplates(list);
      const defaultTpl = list.find(t => t.is_default === 1) || list[0];
      if (defaultTpl && !currentTemplateId) {
        loadTemplate(defaultTpl);
      }
    }).catch(() => {});
  }, [groupBy]); // eslint-disable-line react-hooks/exhaustive-deps

  // 处理导出
  const handleExport = async () => {
    if (productItems.length === 0) { message.warning('无产品数据'); return; }
    if (format === 'excel') {
      exportExcelFile(productItems, fees, settings, pricing);
    } else {
      if (!htmlContent) { message.warning('预览未生成'); return; }
      await exportPDFFile(htmlContent, paperSize);
    }
  };

  const handleBack = () => {
    if (window.history.length > 1) window.history.back();
    else window.close();
  };

  // 加载中
  if (loading) {
    return (
      <div style={EXPORT_STYLES.centerState}>
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  if (!design) {
    return (
      <div style={{ ...EXPORT_STYLES.centerState, flexDirection: 'column', gap: 16 }}>
        <Text type="secondary">方案不存在或已被删除</Text>
        <Button onClick={handleBack}>返回</Button>
      </div>
    );
  }

  return (
    <div style={EXPORT_STYLES.pageContainer}
      data-dev="导出预览 | export_preview">

      {/* 顶部栏 */}
      <div style={{
        ...EXPORT_STYLES.topBar, padding: '6px 16px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <Space size={8}>
          <Button size="small" icon={<ArrowLeftOutlined />} onClick={handleBack}>返回</Button>
          <Divider type="vertical" />
          <Text strong style={{ fontSize: 14 }}>{design.title || '未命名方案'}</Text>
          {customerInfo.name && (
            <Text type="secondary" style={{ fontSize: 12 }}>客户：{customerInfo.name}</Text>
          )}
        </Space>
        <Button type="primary" size="small" icon={<ExportOutlined />} onClick={handleExport}>
          导出 {format === 'excel' ? 'Excel' : 'PDF'}
        </Button>
      </div>

      {/* 主体：左右分栏 */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* 左侧：打印预览 */}
        <div style={EXPORT_STYLES.previewArea}>
          {htmlContent ? (
            <iframe srcDoc={htmlContent} title="报价预览"
              style={{ width: '100%', height: '100%', border: 'none', background: '#fff', display: 'block' }} />
          ) : (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#999', fontSize: 14 }}>
              无产品数据，无法生成预览
            </div>
          )}
        </div>

        {/* 右侧：设置面板 */}
        <div style={{
          width: 320, background: '#fff', flexShrink: 0,
          borderLeft: '1px solid #e8e8e8', padding: 16, overflow: 'auto',
        }}>
          <Text strong style={{ fontSize: 14, display: 'block', marginBottom: 12 }}>导出设置</Text>

          {/* 导出模板选择器 */}
          <div style={{ marginBottom: 12, padding: 10, background: '#fafafa', borderRadius: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Text strong style={{ fontSize: 13 }}>导出模板</Text>
              <span style={{ fontSize: 10, background: '#e6f7ff', color: '#1890ff', padding: '1px 6px', borderRadius: 3, border: '1px solid #91d5ff' }}>
                {paperSize.toUpperCase()} 横版
              </span>
            </div>
            <Select
              value={currentTemplateId || undefined}
              onChange={async (val) => {
                if (!val) return;
                const tpl = templates.find(t => t.id === val);
                if (tpl) loadTemplate(tpl);
              }}
              placeholder="选择模板"
              style={{ width: '100%', marginBottom: 8 }}
              options={templates.map(t => ({ label: `${t.name}${t.is_default === 1 ? ' ★' : ''}`, value: t.id }))}
            />
            <Space>
              <Button size="small" icon={<SaveOutlined />} onClick={async () => {
                if (!currentTemplateId) { message.warning('请先选择模板'); return; }
                await request.put(`/export-templates/${currentTemplateId}`, { config: buildTemplateConfig() });
                message.success('模板已更新');
              }}>保存到当前模板</Button>
              <Button size="small" icon={<PlusCircleOutlined />} onClick={() => {
                Modal.confirm({
                  title: '另存为新模板',
                  content: <Input placeholder="模板名称" id="new-template-name" />,
                  onOk: async () => {
                    const name = document.getElementById('new-template-name')?.value || '未命名模板';
                    await request.post('/export-templates', { name, group_mode: groupBy, config: buildTemplateConfig() });
                    message.success('模板已创建');
                    request.get('/export-templates', { params: { group_mode: groupBy } }).then(res => {
                      const list = res.data?.list || [];
                      setTemplates(list);
                    }).catch(() => {});
                  },
                });
              }}>另存为</Button>
            </Space>
          </div>

          {/* 封面设置 */}
          <div style={{ marginBottom: 20 }}>
            <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>封面设置</Text>

            <div style={{ marginBottom: 12 }}>
              <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>封面 Logo</Text>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Input
                  value={coverLogo}
                  onChange={e => setCoverLogo(e.target.value)}
                  placeholder="输入 Logo 图片 URL，或点击上传"
                  size="small"
                  style={{ flex: 1 }}
                />
                <Upload
                  showUploadList={false}
                  customRequest={async ({ file, onSuccess }) => {
                    const fd = new FormData();
                    fd.append('file', file);
                    try {
                      const res = await request.post('/designs/upload-plan', fd, { headers: { 'Content-Type': undefined } });
                      const url = (res.data || res).data?.url || (res.data || res).url || '';
                      setCoverLogo(url);
                      message.success('Logo 上传成功');
                      onSuccess();
                    } catch { message.error('上传失败'); }
                  }}
                >
                  <Button size="small" icon={<UploadOutlined />}>上传</Button>
                </Upload>
              </div>
              {coverLogo && (
                <div style={{ marginTop: 8, width: 80, height: 40, borderRadius: 6, overflow: 'hidden', border: '1px solid #f0f0f0' }}>
                  <img src={coverLogo} alt="Logo预览" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
              )}
            </div>

            <div style={{ marginBottom: 12 }}>
              <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>封面背景图</Text>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Input
                  value={coverBgImage}
                  onChange={e => setCoverBgImage(e.target.value)}
                  placeholder="背景图URL，16:9比例最佳"
                  size="small"
                  style={{ flex: 1 }}
                />
                <Upload
                  showUploadList={false}
                  customRequest={async ({ file, onSuccess }) => {
                    const fd = new FormData();
                    fd.append('file', file);
                    try {
                      const res = await request.post('/designs/upload-plan', fd, { headers: { 'Content-Type': undefined } });
                      const url = (res.data || res).data?.url || (res.data || res).url || '';
                      setCoverBgImage(url);
                      message.success('背景图上传成功');
                      onSuccess();
                    } catch { message.error('上传失败'); }
                  }}
                >
                  <Button size="small" icon={<UploadOutlined />}>上传</Button>
                </Upload>
              </div>
              {coverBgImage && (
                <div style={{ marginTop: 8, width: '100%', height: 60, borderRadius: 6, overflow: 'hidden', border: '1px solid #f0f0f0' }}>
                  <img src={coverBgImage} alt="背景图预览" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}
            </div>

            <div style={{ marginBottom: 8 }}>
              <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>公司名称</Text>
              <Input size="small" value={companyName} onChange={e => setCompanyName(e.target.value)} placeholder="如：XX智能科技有限公司" />
            </div>

            <div style={{ marginBottom: 8 }}>
              <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>封面副标题</Text>
              <Input size="small" value={coverSubtitle} onChange={e => setCoverSubtitle(e.target.value)} placeholder="如：全屋智能整装解决方案" />
            </div>

            <div style={{ marginBottom: 8 }}>
              <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>封面主标题</Text>
              <Input size="small" value={coverTitle} onChange={e => setCoverTitle(e.target.value)}
                placeholder="智能家居方案" />
              <Text type="secondary" style={{ fontSize: 10, display: 'block', marginTop: 2 }}>模板级统一标题，如"全屋智能报价"</Text>
            </div>

            <Checkbox checked={!hideCompanyName} onChange={e => setHideCompanyName(!e.target.checked)} style={{ marginTop: 4 }}>显示公司名称</Checkbox>
          </div>

          <div style={{ marginBottom: 20 }}>
            <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>导出主题</Text>
            <Segmented value={themeKey} onChange={setThemeKey}
              options={[
                { label: '奢华金黑', value: 'luxury-gold' },
                { label: '极简白底', value: 'clean-white' },
                { label: '温暖米色', value: 'warm-beige' },
                { label: '轻奢灰调', value: 'light-gray' },
              ]} />
          </div>

          <div style={{ marginBottom: 20 }}>
            <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>导出格式</Text>
            <Radio.Group value={format} onChange={e => setFormat(e.target.value)} style={{ marginBottom: 8 }}>
              <Radio.Button value="pdf">PDF</Radio.Button>
              <Radio.Button value="excel">Excel</Radio.Button>
            </Radio.Group>
            {format === 'pdf' && (
              <div style={{ marginTop: 8 }}>
                <Text type="secondary" style={{ fontSize: 11, display: 'block', marginBottom: 4 }}>纸张规格</Text>
                <Radio.Group value={paperSize} onChange={e => setPaperSize(e.target.value)} size="small">
                  <Radio.Button value="a3">A3 横版</Radio.Button>
                  <Radio.Button value="a4">A4 横版</Radio.Button>
                </Radio.Group>
              </div>
            )}
          </div>

          <div style={{ marginBottom: 20 }}>
            <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>表格选项</Text>
            <Checkbox checked={hideModel} onChange={e => setHideModel(e.target.checked)}>隐藏型号（显示分类名）</Checkbox>
          </div>

          <div style={{ marginBottom: 20 }}>
            <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 4 }}>分组方式</Text>
            <Select value={groupBy} onChange={setGroupBy} style={{ width: 120 }}
              options={[
                { label: '按房间', value: 'room' },
                { label: '按分类', value: 'category' },
                { label: '不分组', value: 'none' },
              ]} />
          </div>

          {format === 'pdf' && (
            <div style={{ marginBottom: 20 }}>
              <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>包含内容</Text>
              <Checkbox checked={includeCover} onChange={e => setIncludeCover(e.target.checked)}>封面</Checkbox>
              <br />
              <Checkbox checked={includeIntroPages} onChange={e => setIncludeIntroPages(e.target.checked)}>产品导览页</Checkbox>
              <br />
              <Checkbox checked={hideCustomerInfo} onChange={e => setHideCustomerInfo(e.target.checked)}>隐藏客户信息</Checkbox>
            </div>
          )}

          {format === 'pdf' && (
            <div style={{ marginBottom: 20 }}>
              <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>页面编排</Text>
              <PageSequencer pages={pageSequence} onChange={setPageSequence} />
            </div>
          )}

          {format === 'pdf' && (
            <div style={{ marginBottom: 20 }}>
              <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>封底内容</Text>
              <Checkbox checked={showCompanyContact} onChange={e => setShowCompanyContact(e.target.checked)}>公司联系方式</Checkbox>
              <br />
              <Checkbox checked={showQRCode} onChange={e => setShowQRCode(e.target.checked)}>二维码</Checkbox>
              <br />
              <Checkbox checked={showServicePromise} onChange={e => setShowServicePromise(e.target.checked)}>服务承诺</Checkbox>
              <br />
              <Checkbox checked={showThanks} onChange={e => setShowThanks(e.target.checked)}>致谢语</Checkbox>
            </div>
          )}

          {format === 'pdf' && includeIntroPages && (
            <div style={{ marginBottom: 20 }}>
              <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>导览页图片</Text>

              <Upload
                multiple
                showUploadList={false}
                customRequest={async ({ file, onSuccess }) => {
                  const fd = new FormData();
                  fd.append('file', file);
                  try {
                    const res = await request.post('/designs/upload-intro-image', fd, { headers: { 'Content-Type': undefined } });
                    const url = res?.data?.data?.url || res?.data?.url || '';
                    const newImg = { id: Date.now().toString() + Math.random().toString(36).slice(2), url, name: file.name.replace(/\.[^.]+$/, ''), assignedTo: '' };
                    setIntroImages(prev => [...prev, newImg]);
                    message.success(`${file.name} 上传成功`);
                    onSuccess();
                  } catch { message.error(`${file.name} 上传失败`); }
                }}
              >
                <Button icon={<UploadOutlined />} block>批量上传图片（可多选）</Button>
              </Upload>

              {introImages.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  {introImages.map((img, idx) => (
                    <div key={img.id} style={{
                      display: 'flex', alignItems: 'center', gap: 8, padding: 8,
                      marginBottom: 8, background: '#fafafa', borderRadius: 8,
                      border: '1px solid #f0f0f0',
                    }}>
                      {/* Drag handle */}
                      <span style={{ cursor: 'grab', color: '#bbb', fontSize: 16, userSelect: 'none' }}>
                        <HolderOutlined />
                      </span>

                      {/* Thumbnail */}
                      <img src={img.url} alt="" style={{ width: 48, height: 32, borderRadius: 4, objectFit: 'cover', flexShrink: 0 }} />

                      {/* Name */}
                      <Input
                        size="small"
                        value={img.name}
                        onChange={e => {
                          const updated = [...introImages];
                          updated[idx] = { ...updated[idx], name: e.target.value };
                          setIntroImages(updated);
                        }}
                        placeholder="图片名称"
                        style={{ flex: 1, minWidth: 80 }}
                      />

                      {/* Assign to */}
                      <Select
                        size="small"
                        value={img.assignedTo || undefined}
                        onChange={val => {
                          const updated = [...introImages];
                          updated[idx] = { ...updated[idx], assignedTo: val || '' };
                          setIntroImages(updated);
                        }}
                        placeholder="分配到"
                        style={{ width: 100 }}
                        allowClear
                        options={groupNames.map(g => ({ label: g, value: g }))}
                      />

                      {/* Move up/down */}
                      <Button type="text" size="small" icon={<UpOutlined />}
                        disabled={idx === 0}
                        onClick={() => {
                          if (idx === 0) return;
                          const updated = [...introImages];
                          [updated[idx - 1], updated[idx]] = [updated[idx], updated[idx - 1]];
                          setIntroImages(updated);
                        }} />
                      <Button type="text" size="small" icon={<DownOutlined />}
                        disabled={idx === introImages.length - 1}
                        onClick={() => {
                          if (idx === introImages.length - 1) return;
                          const updated = [...introImages];
                          [updated[idx], updated[idx + 1]] = [updated[idx + 1], updated[idx]];
                          setIntroImages(updated);
                        }} />

                      {/* Delete */}
                      <Button type="text" size="small" danger icon={<DeleteOutlined />}
                        onClick={() => setIntroImages(prev => prev.filter(item => item.id !== img.id))} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 价格汇总 */}
          <Divider />
          <div style={{ background: '#fafafa', padding: 12, borderRadius: 8 }}>
            <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>价格汇总</Text>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <Text type="secondary">产品数量</Text>
                <Text>{productItems.length} 件</Text>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <Text type="secondary">硬件小计</Text>
                <Text>¥{pricing.hardwareSubtotal.toFixed(2)}</Text>
              </div>
              {pricing.giftItems.length > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text type="secondary">赠送</Text>
                  <Text style={{ color: '#ff4d4f' }}>{pricing.giftItems.length} 件</Text>
                </div>
              )}
              {fees.length > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Text type="secondary">服务费</Text>
                  <Text>¥{pricing.feeTotal.toFixed(2)}</Text>
                </div>
              )}
              <Divider style={{ margin: '4px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <Text strong>总计</Text>
                <Text strong style={{ color: '#ff4d4f', fontSize: 16 }}>¥{pricing.finalTotal.toFixed(2)}</Text>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
