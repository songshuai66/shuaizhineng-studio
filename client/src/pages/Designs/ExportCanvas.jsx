import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Radio, Checkbox, Button, Space, Typography, Spin, message, Divider, Input, Segmented, Upload, Select, Modal } from 'antd';
import { ArrowLeftOutlined, DeleteOutlined, ExportOutlined, UploadOutlined, HolderOutlined, UpOutlined, DownOutlined, SaveOutlined, PlusCircleOutlined } from '@ant-design/icons';
import PageSequencer from './components/PageSequencer';
import request from '../../utils/request';
import { THEMES, ROOM_SCENE_PRESETS, CATEGORY_HERO_PRESETS, generateCanvasPDF } from './ExportCanvasUtils';
import { EXPORT_STYLES } from './constants';

const { Text, Title } = Typography;

export default function ExportCanvas() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [design, setDesign] = useState(null);
  const [pdfDataUri, setPdfDataUri] = useState('');

  // 设置状态
  const [themeKey, setThemeKey] = useState('luxury-gold');
  const [displayMode, setDisplayMode] = useState('room');
  const [includeCover, setIncludeCover] = useState(true);
  const [includeFloorPlan, setIncludeFloorPlan] = useState(true);
  const [includeFeeSummary, setIncludeFeeSummary] = useState(true);
  const [includeQuoteInfo, setIncludeQuoteInfo] = useState(true);
  const [showCustomerInfo, setShowCustomerInfo] = useState(true);
  const [showModel, setShowModel] = useState(true);
  const [showRetailPrice, setShowRetailPrice] = useState(true);
  const [format, setFormat] = useState('pdf');
  const [sceneConfigs, setSceneConfigs] = useState({});
  const [heroConfigs, setHeroConfigs] = useState({});
  const [stageImage, setStageImage] = useState('');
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
    const cached = sessionStorage.getItem(`canvas-export-${id}`);
    if (cached) {
      try { const parsed = JSON.parse(cached); setStageImage(parsed.stageImage || ''); } catch {}
    }
    request.get(`/designs/${id}`)
      .then(res => {
        if (res?.code === 200 && res.data) {
          const d = res.data;
          const items = typeof d.items === 'string' ? JSON.parse(d.items) : (d.items || []);
          setDesign({ ...d, items });
          setCoverTitle(d.title || '');
          setSchemeName(d.title || '');
          const rooms = [...new Set(items.map(i => i.room).filter(Boolean))];
          const sc = {};
          rooms.forEach(r => { if (ROOM_SCENE_PRESETS[r]) sc[r] = { ...ROOM_SCENE_PRESETS[r] }; });
          setSceneConfigs(sc);
          const cats = [...new Set(items.map(i => i.category_name).filter(Boolean))];
          const hc = {};
          cats.forEach(c => { if (CATEGORY_HERO_PRESETS[c]) hc[c] = { ...CATEGORY_HERO_PRESETS[c] }; });
          setHeroConfigs(hc);
        } else {
          message.error('方案不存在');
        }
      })
      .catch(() => { message.error('加载失败'); })
      .finally(() => setLoading(false));
  }, [id]);

  const roomNames = useMemo(() => {
    if (!design?.items) return [];
    return [...new Set(design.items.map(i => i.room).filter(Boolean))];
  }, [design]);

  const categoryNames = useMemo(() => {
    if (!design?.items) return [];
    return [...new Set(design.items.map(i => i.category_name).filter(Boolean))];
  }, [design]);

  const sceneConfigsWithImages = useMemo(() => {
    const sc = { ...sceneConfigs };
    introImages.forEach(img => {
      if (img.assignedTo && sc[img.assignedTo]) {
        sc[img.assignedTo] = { ...sc[img.assignedTo], image: img.url, imageName: img.name };
      }
    });
    return sc;
  }, [sceneConfigs, introImages]);

  const heroConfigsWithImages = useMemo(() => {
    const hc = { ...heroConfigs };
    introImages.forEach(img => {
      if (img.assignedTo && hc[img.assignedTo]) {
        hc[img.assignedTo] = { ...hc[img.assignedTo], image: img.url, imageName: img.name };
      }
    });
    return hc;
  }, [heroConfigs, introImages]);

  const settings = useMemo(() => ({
    themeKey, displayMode, includeCover, includeFloorPlan,
    includeFeeSummary, includeQuoteInfo, showCustomerInfo, showModel, showRetailPrice,
    sceneConfigs: sceneConfigsWithImages, heroConfigs: heroConfigsWithImages,
    coverLogo, coverBgImage, companyName, coverSubtitle,
    coverTitle, hideCompanyName,
    showCompanyContact, showQRCode, showServicePromise, showThanks,
  }), [themeKey, displayMode, includeCover, includeFloorPlan, includeFeeSummary, includeQuoteInfo,
      showCustomerInfo, showModel, showRetailPrice, sceneConfigsWithImages, heroConfigsWithImages,
      coverLogo, coverBgImage, companyName, coverSubtitle,
      coverTitle, hideCompanyName,
      showCompanyContact, showQRCode, showServicePromise, showThanks]);

  const regeneratePreview = useCallback(() => {
    if (!design || design.items.length === 0) { setPdfDataUri(''); return; }
    try {
      const uri = generateCanvasPDF(design.items, {
        ...settings,
        paperSize: design.paper_size || 'a3-landscape',
        coverTitle: coverTitle || design.title || '智能家居方案',
        hideCompanyName,
        showCompanyContact, showQRCode, showServicePromise, showThanks,
      }, stageImage, {
        title: design.title || '智能家居方案',
        clientName: design.customer_name || '',
        address: design.address || '',
        houseArea: design.house_area || '',
        companyName: companyName || '',
        coverLogo: coverLogo || '',
        coverBgImage: coverBgImage || '',
        coverSubtitle: coverSubtitle || '',
        coverTitle: coverTitle || design.title || '智能家居方案',
        schemeName: schemeName || design.title || '',
        hideCompanyName,
        showCompanyContact, showQRCode, showServicePromise, showThanks,
      });
      setPdfDataUri(uri);
    } catch { /* ignore */ }
  }, [design, settings, stageImage]);

  useEffect(() => { regeneratePreview(); }, [regeneratePreview]);

  // 加载导出模板
  const loadTemplate = useCallback((tpl) => {
    setCurrentTemplateId(tpl.id);
    setCurrentTemplateName(tpl.name);
    try {
      const cfg = typeof tpl.config === 'string' ? JSON.parse(tpl.config) : tpl.config;
      if (cfg.theme) setThemeKey(cfg.theme);
      if (cfg.displayMode) setDisplayMode(cfg.displayMode);
      if (cfg.cover) {
        if (cfg.cover.coverLogo) setCoverLogo(cfg.cover.coverLogo);
        if (cfg.cover.coverBgImage) setCoverBgImage(cfg.cover.coverBgImage);
        if (cfg.cover.companyName) setCompanyName(cfg.cover.companyName);
        if (cfg.cover.coverSubtitle) setCoverSubtitle(cfg.cover.coverSubtitle);
        if (cfg.cover.coverTitle) setCoverTitle(cfg.cover.coverTitle);
        if (cfg.cover.hideCompanyName != null) setHideCompanyName(cfg.cover.hideCompanyName);
      }
      if (cfg.table) {
        if (cfg.table.showModel != null) setShowModel(cfg.table.showModel);
        if (cfg.table.showRetailPrice != null) setShowRetailPrice(cfg.table.showRetailPrice);
        if (cfg.table.showCustomerInfo != null) setShowCustomerInfo(cfg.table.showCustomerInfo);
      }
      if (cfg.footer) {
        if (cfg.footer.showCompanyContact != null) setShowCompanyContact(cfg.footer.showCompanyContact);
        if (cfg.footer.showQRCode != null) setShowQRCode(cfg.footer.showQRCode);
        if (cfg.footer.showServicePromise != null) setShowServicePromise(cfg.footer.showServicePromise);
        if (cfg.footer.showThanks != null) setShowThanks(cfg.footer.showThanks);
      }
      if (cfg.sections) {
        if (cfg.sections.cover != null) setIncludeCover(cfg.sections.cover);
        if (cfg.sections.floorPlan != null) setIncludeFloorPlan(cfg.sections.floorPlan);
        if (cfg.sections.fees != null) setIncludeFeeSummary(cfg.sections.fees);
        if (cfg.sections.quoteInfo != null) setIncludeQuoteInfo(cfg.sections.quoteInfo);
      }
      if (cfg.pageSequence) setPageSequence(cfg.pageSequence);
    } catch { /* ignore */ }
  }, []);

  // 构建设置快照用于保存模板
  const buildTemplateConfig = useCallback(() => ({
    theme: themeKey,
    displayMode,
    cover: { coverLogo, coverBgImage, companyName, coverSubtitle, coverTitle, hideCompanyName },
    table: { showModel, showRetailPrice, showCustomerInfo },
    footer: { showCompanyContact, showQRCode, showServicePromise, showThanks },
    pageSequence,
    sections: { cover: includeCover, floorPlan: includeFloorPlan, fees: includeFeeSummary, quoteInfo: includeQuoteInfo },
  }), [themeKey, displayMode, coverLogo, coverBgImage, companyName, coverSubtitle, coverTitle, hideCompanyName,
      showModel, showRetailPrice, showCustomerInfo, showCompanyContact, showQRCode, showServicePromise, showThanks,
      pageSequence, includeCover, includeFloorPlan, includeFeeSummary, includeQuoteInfo]);

  // 加载模板列表
  useEffect(() => {
    request.get('/export-templates', { params: { group_mode: displayMode } }).then(res => {
      const list = res.data?.list || [];
      setTemplates(list);
      const defaultTpl = list.find(t => t.is_default === 1) || list[0];
      if (defaultTpl && !currentTemplateId) {
        loadTemplate(defaultTpl);
      }
    }).catch(() => {});
  }, [displayMode]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleExport = () => {
    if (!pdfDataUri) { message.warning('PDF 未生成'); return; }
    const link = document.createElement('a');
    link.href = pdfDataUri;
    link.download = `${design?.title || '智能方案'}.pdf`;
    link.click();
    message.success('导出成功');
  };

  const handleBack = () => {
    if (window.history.length > 1) window.history.back();
    else window.close();
  };

  if (loading) {
    return <div style={EXPORT_STYLES.centerState}><Spin size="large" tip="加载中..." /></div>;
  }

  if (!design) {
    return (
      <div style={{ ...EXPORT_STYLES.centerState, flexDirection: 'column', gap: 16 }}>
        <Text type="secondary">方案不存在</Text>
        <Button onClick={handleBack}>返回</Button>
      </div>
    );
  }

  const deviceCount = design.items.length;
  const totalPrice = design.items.reduce((s, d) => s + (d.retail_price || 0) * (d.quantity || 0), 0);

  return (
    <div style={EXPORT_STYLES.pageContainer}
      data-dev="Canvas导出预览 | export_canvas">

      <div style={{
        ...EXPORT_STYLES.topBar, padding: '8px 20px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={handleBack}>返回</Button>
          <Divider type="vertical" />
          <Text strong style={{ fontSize: 15 }}>{design.title || '未命名方案'}</Text>
          <Text type="secondary" style={{ fontSize: 13 }}>{deviceCount} 件设备 · ¥{totalPrice.toFixed(0)}</Text>
        </Space>
        <Button type="primary" icon={<ExportOutlined />} onClick={handleExport}>导出 PDF</Button>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <div style={{
          width: '55%', display: 'flex', flexDirection: 'column',
          alignItems: 'center', padding: 20, overflow: 'auto', background: '#e0e0e0',
        }}>
          {pdfDataUri ? (
            <iframe src={pdfDataUri} title="PDF 预览"
              style={{ width: '100%', height: '100%', border: '1px solid #ccc', borderRadius: 4, background: '#fff' }} />
          ) : (
            <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#999' }}>
              无设备数据，无法生成预览
            </div>
          )}
        </div>

        <div style={{
          width: '45%', background: '#fff',
          borderLeft: '1px solid #e8e8e8', padding: 20, overflow: 'auto',
        }}>
          <Title level={5} style={{ marginTop: 0 }}>导出设置</Title>

          {/* 导出模板选择器 */}
          <div style={{ marginBottom: 16, padding: 12, background: '#fafafa', borderRadius: 8 }}>
            <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>导出模板</Text>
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
                    await request.post('/export-templates', { name, group_mode: displayMode, config: buildTemplateConfig() });
                    message.success('模板已创建');
                    // 重新加载模板列表
                    request.get('/export-templates', { params: { group_mode: displayMode } }).then(res => {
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
            <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>设备展示方式</Text>
            <Segmented value={displayMode} onChange={setDisplayMode}
              options={[
                { label: '按房间+场景', value: 'room' },
                { label: '按分类+导览', value: 'category' },
                { label: '纯列表', value: 'flat' },
              ]} />
          </div>

          <div style={{ marginBottom: 20 }}>
            <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>包含内容</Text>
            <Checkbox checked={includeCover} onChange={e => setIncludeCover(e.target.checked)}>封面</Checkbox>
            <br />
            <Checkbox checked={includeFloorPlan} onChange={e => setIncludeFloorPlan(e.target.checked)}>全屋效果图</Checkbox>
            <br />
            <Checkbox checked={includeFeeSummary} onChange={e => setIncludeFeeSummary(e.target.checked)}>费用汇总</Checkbox>
            <br />
            <Checkbox checked={includeQuoteInfo} onChange={e => setIncludeQuoteInfo(e.target.checked)}>报价信息</Checkbox>
          </div>

          {/* 页面编排 */}
          <div style={{ marginBottom: 20 }}>
            <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>页面编排</Text>
            <PageSequencer pages={pageSequence} onChange={setPageSequence} />
          </div>

          {/* 导览页图片管理 */}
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
                      options={[
                        ...roomNames.map(r => ({ label: r, value: r })),
                        ...categoryNames.map(c => ({ label: c, value: c })),
                      ]}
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

          {displayMode === 'room' && Object.keys(sceneConfigs).length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>房间场景（可编辑）</Text>
              {Object.entries(sceneConfigs).map(([room, cfg]) => (
                <div key={room} style={{ marginBottom: 8, padding: 8, background: '#fafafa', borderRadius: 6 }}>
                  <Text strong style={{ fontSize: 12 }}>{cfg.emoji} {room} → {cfg.name}</Text>
                  <Input size="small" value={cfg.name}
                    onChange={e => setSceneConfigs(prev => ({ ...prev, [room]: { ...prev[room], name: e.target.value } }))}
                    style={{ marginTop: 4 }} placeholder="场景名称" />
                  <Input size="small" value={cfg.desc}
                    onChange={e => setSceneConfigs(prev => ({ ...prev, [room]: { ...prev[room], desc: e.target.value } }))}
                    style={{ marginTop: 4 }} placeholder="场景描述" />
                </div>
              ))}
            </div>
          )}

          {displayMode === 'category' && Object.keys(heroConfigs).length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>分类导览（可编辑）</Text>
              {Object.entries(heroConfigs).map(([cat, cfg]) => (
                <div key={cat} style={{ marginBottom: 8, padding: 8, background: '#fafafa', borderRadius: 6 }}>
                  <Text strong style={{ fontSize: 12 }}>{cfg.emoji} {cat} → {cfg.title}</Text>
                  <Input size="small" value={cfg.title}
                    onChange={e => setHeroConfigs(prev => ({ ...prev, [cat]: { ...prev[cat], title: e.target.value } }))}
                    style={{ marginTop: 4 }} placeholder="导览标题" />
                  <Input.TextArea size="small" rows={2} value={cfg.desc}
                    onChange={e => setHeroConfigs(prev => ({ ...prev, [cat]: { ...prev[cat], desc: e.target.value } }))}
                    style={{ marginTop: 4 }} placeholder="广告语/技术亮点" />
                </div>
              ))}
            </div>
          )}

          <div style={{ marginBottom: 20 }}>
            <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>显示选项</Text>
            <Checkbox checked={showCustomerInfo} onChange={e => setShowCustomerInfo(e.target.checked)}>显示客户信息</Checkbox>
            <br />
            <Checkbox checked={showModel} onChange={e => setShowModel(e.target.checked)}>显示型号</Checkbox>
            <br />
            <Checkbox checked={showRetailPrice} onChange={e => setShowRetailPrice(e.target.checked)}>显示零售价</Checkbox>
          </div>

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

          <div style={{ marginBottom: 20 }}>
            <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>导出格式</Text>
            <Radio.Group value={format} onChange={e => setFormat(e.target.value)}>
              <Radio.Button value="pdf">PDF</Radio.Button>
            </Radio.Group>
          </div>

          <Divider />
          <div style={{ background: '#fafafa', padding: 12, borderRadius: 8 }}>
            <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>价格汇总</Text>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <Text type="secondary">设备数量</Text><Text>{deviceCount} 件</Text>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
              <Text type="secondary">硬件小计</Text><Text>¥{totalPrice.toFixed(2)}</Text>
            </div>
            <Divider style={{ margin: '8px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <Text strong>总计</Text>
              <Text strong style={{ color: '#ff4d4f', fontSize: 16 }}>¥{totalPrice.toFixed(2)}</Text>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
