import {
  AppstoreOutlined, BulbOutlined, HighlightOutlined, ThunderboltOutlined,
  LockOutlined, VideoCameraOutlined, AimOutlined, BellOutlined,
  SoundOutlined, WifiOutlined, GlobalOutlined, PlayCircleOutlined,
  ProjectOutlined, ControlOutlined, ColumnWidthOutlined, CloudOutlined,
  DashboardOutlined,
} from '@ant-design/icons';

const CATEGORY_STYLE = {
  '智能灯泡':   { color: '#f59e0b', bg: '#fef3c7', icon: BulbOutlined },
  '智能灯带':   { color: '#8b5cf6', bg: '#ede9fe', icon: HighlightOutlined },
  '智能吸顶灯': { color: '#f59e0b', bg: '#fef3c7', icon: BulbOutlined },
  '智能开关':   { color: '#ec4899', bg: '#fce7f3', icon: ThunderboltOutlined },
  '智能门锁':   { color: '#3b82f6', bg: '#dbeafe', icon: LockOutlined },
  '智能摄像头': { color: '#06b6d4', bg: '#cffafe', icon: VideoCameraOutlined },
  '传感器':     { color: '#10b981', bg: '#d1fae5', icon: AimOutlined },
  '智能门铃':   { color: '#f97316', bg: '#ffedd5', icon: BellOutlined },
  '智能窗帘电机': { color: '#6366f1', bg: '#e0e7ff', icon: ColumnWidthOutlined },
  '智能百叶窗': { color: '#84cc16', bg: '#ecfccb', icon: ColumnWidthOutlined },
  '空气净化器': { color: '#14b8a6', bg: '#ccfbf1', icon: CloudOutlined },
  '温湿度传感器': { color: '#e11d48', bg: '#ffe4e6', icon: DashboardOutlined },
  '空调伴侣':   { color: '#06b6d4', bg: '#cffafe', icon: ControlOutlined },
  '新风系统':   { color: '#22c55e', bg: '#dcfce7', icon: CloudOutlined },
  '智能音箱':   { color: '#7c3aed', bg: '#ede9fe', icon: SoundOutlined },
  '智能电视':   { color: '#2563eb', bg: '#dbeafe', icon: PlayCircleOutlined },
  '智能投影':   { color: '#d946ef', bg: '#fae8ff', icon: ProjectOutlined },
  '路由器':     { color: '#0891b2', bg: '#cffafe', icon: WifiOutlined },
  '网关':       { color: '#ea580c', bg: '#ffedd5', icon: GlobalOutlined },
  'Mesh组网':   { color: '#0d9488', bg: '#ccfbf1', icon: GlobalOutlined },
};

const getCatStyle = (catName) => CATEGORY_STYLE[catName] || { color: '#6b7280', bg: '#f3f4f6', icon: AppstoreOutlined };

const CAT_COLORS = {
  '智能灯泡': '#14b8a6', '智能灯带': '#8b5cf6', '智能吸顶灯': '#f59e0b',
  '智能开关': '#ec4899', '智能门锁': '#3b82f6', '智能摄像头': '#06b6d4',
  '传感器': '#10b981', '智能门铃': '#f97316', '智能窗帘电机': '#6366f1',
  '智能百叶窗': '#84cc16', '空气净化器': '#14b8a6', '温湿度传感器': '#e11d48',
  '空调伴侣': '#06b6d4', '新风系统': '#22c55e', '智能音箱': '#7c3aed',
  '智能电视': '#2563eb', '智能投影': '#d946ef', '路由器': '#0891b2',
  '网关': '#ea580c', 'Mesh组网': '#0d9488',
};

const CAT_EMOJI = {
  '智能灯泡': '💡', '智能灯带': '💡', '智能吸顶灯': '💡',
  '智能开关': '🔘', '智能门锁': '🔐', '智能摄像头': '📷',
  '传感器': '📡', '智能门铃': '🔔', '智能窗帘电机': '🪟',
  '智能百叶窗': '🪟', '空气净化器': '🏠', '温湿度传感器': '🌡️',
  '空调伴侣': '❄️', '新风系统': '🌬️', '智能音箱': '🔊',
  '智能电视': '📺', '智能投影': '📽️', '路由器': '📶',
  '网关': '🌐', 'Mesh组网': '📶',
};

// ========== Paper Size Configuration ==========
const MM_TO_PX = 96 / 25.4;

const PAPER_SIZES = {
  'a3-landscape': { label: 'A3横向', widthMm: 420, heightMm: 297 },
  'a3-portrait': { label: 'A3纵向', widthMm: 297, heightMm: 420 },
  'a4': { label: 'A4', widthMm: 297, heightMm: 210 },
};

const PAPER_SIZE_OPTIONS = Object.entries(PAPER_SIZES).map(([value, { label }]) => ({ label, value }));

const PAPER_PADDING = 40;

/** Calculate paper display layout within the stage bounds */
function getPaperLayout(stageWidth, stageHeight, paperSize) {
  const config = PAPER_SIZES[paperSize] || PAPER_SIZES['a3-landscape'];
  const aspectRatio = config.widthMm / config.heightMm;
  const maxWidth = stageWidth - PAPER_PADDING * 2;
  const maxHeight = stageHeight - PAPER_PADDING * 2;

  let paperWidth, paperHeight;
  if (maxWidth / maxHeight > aspectRatio) {
    paperHeight = maxHeight;
    paperWidth = paperHeight * aspectRatio;
  } else {
    paperWidth = maxWidth;
    paperHeight = paperWidth / aspectRatio;
  }

  return {
    x: Math.floor((stageWidth - paperWidth) / 2),
    y: Math.floor((stageHeight - paperHeight) / 2),
    width: Math.round(paperWidth),
    height: Math.round(paperHeight),
    naturalWidth: Math.round(config.widthMm * MM_TO_PX),
    naturalHeight: Math.round(config.heightMm * MM_TO_PX),
    mmWidth: config.widthMm,
    mmHeight: config.heightMm,
  };
}

/** Get jsPDF format/orientation matching the paper size */
function getPdfConfig(paperSize) {
  switch (paperSize) {
    case 'a3-landscape': return { format: 'a4', orientation: 'landscape' };
    case 'a3-portrait': return { format: 'a4', orientation: 'portrait' };
    case 'a4': return { format: 'a4', orientation: 'landscape' };
    default: return { format: 'a4', orientation: 'landscape' };
  }
}

// ========== Shared Room & Utility Helpers ==========
const ROOM_ICONS = {
  '客厅': '🛋️', '主卧': '🛏️', '次卧': '🛏️', '儿童房': '🧸',
  '书房': '📚', '餐厅': '🍽️', '厨房': '🍳', '卫生间': '🚿',
  '主卫': '🚿', '次卫': '🚿', '阳台': '🌿', '走廊': '🚪',
  '玄关': '👟', '储物间': '📦', '衣帽间': '👗', '地下室': '🏚️',
};

const getRoomIcon = (roomName) => ROOM_ICONS[roomName] || '🏠';

const isFunctionalAttr = (key) => {
  const kl = (key || '').toLowerCase();
  return !kl.includes('颜色') && !kl.includes('色') && !kl.includes('材质') && !kl.includes('外观') && !kl.includes('表面') && !kl.includes('尺寸') && !kl.includes('重量');
};

const parseAttrs = (record) => {
  if (!record) return {};
  const raw = record.variant_attrs;
  if (!raw) return {};
  if (typeof raw === 'string') {
    try { return JSON.parse(raw); } catch { return {}; }
  }
  return raw;
};

const groupItems = (items, groupKey = 'room') => {
  const groups = {};
  items.forEach((item) => {
    const key = item[groupKey] || '未分组';
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
  });
  return groups;
};

// ========== Room Presets & Region Colors ==========
const ROOM_PRESETS = ['入户', '客厅', '餐厅', '主卧', '主卫', '次卧', '客卫', '书房', '阳台'];

const REGION_COLORS = ['#1677ff', '#52c41a', '#fa8c16', '#eb2f96', '#722ed1', '#13c2c2', '#f5222d', '#faad14'];

// ========== Export Page Shared Styles ==========
// 两套导出页面（ExportPreview / ExportCanvas）使用统一的视觉风格
const EXPORT_STYLES = {
  pageContainer: { display: 'flex', flexDirection: 'column', height: '100vh', background: '#f5f5f5' },
  topBar: { background: '#fff', borderBottom: '1px solid #e8e8e8', flexShrink: 0 },
  previewArea: { flex: 1, overflow: 'auto', background: '#e8e8e8' },
  settingsPanel: { width: 320, background: '#fff', flexShrink: 0, borderLeft: '1px solid #f0f0f0', overflow: 'auto' },
  sectionTitle: { fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 8 },
  formLabel: { fontSize: 12, display: 'block', marginBottom: 4, color: '#666' },
  sectionBox: { marginBottom: 16, padding: 12, background: '#fafafa', borderRadius: 8 },
  centerState: { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' },
};

export { CATEGORY_STYLE, getCatStyle, CAT_COLORS, CAT_EMOJI, PAPER_SIZES, PAPER_SIZE_OPTIONS, MM_TO_PX, getPaperLayout, getPdfConfig, ROOM_ICONS, getRoomIcon, isFunctionalAttr, parseAttrs, groupItems, ROOM_PRESETS, REGION_COLORS, EXPORT_STYLES };
