import {
  AppstoreOutlined, BulbOutlined, HighlightOutlined, ThunderboltOutlined,
  LockOutlined, VideoCameraOutlined, AimOutlined, BellOutlined,
  ColumnWidthOutlined, CloudOutlined, DashboardOutlined, ControlOutlined,
  SoundOutlined, PlayCircleOutlined, ProjectOutlined, WifiOutlined, GlobalOutlined,
} from '@ant-design/icons';

export const STATUS_MAP = { 1: '打开', 0: '关闭', 2: '已删除' };
export const STATUS_COLOR = { 1: 'green', 0: 'orange', 2: 'red' };

export const CATEGORY_STYLE = {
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
  'Mesh组网':   { color: '#0d9488', bg: '#ccfbf1', icon: WifiOutlined },
};

export function getCatStyle(catName) {
  return CATEGORY_STYLE[catName] || { color: '#6b7280', bg: '#f3f4f6', icon: AppstoreOutlined };
}
