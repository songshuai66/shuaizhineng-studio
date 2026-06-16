// 套餐主题配色（方案2：差异式）
export const TIER_THEME = {
  personal: {
    label: '单人版',
    sidebarBg: '#f6ffed',
    sidebarBorder: '#b7eb8f',
    sidebarMenuHover: 'rgba(82,196,26,0.08)',
    sidebarMenuSelected: 'rgba(82,196,26,0.15)',
    logoBg: 'linear-gradient(135deg, #52c41a 0%, #389e0d 100%)',
    logoColor: '#52c41a',
    textColor: '#1d1d1f',
    primaryColor: '#52c41a',
    icon: '☀',
  },
  team: {
    label: '团队版',
    sidebarBg: '#f0f7ff',
    sidebarBorder: '#91caff',
    sidebarMenuHover: 'rgba(22,119,255,0.08)',
    sidebarMenuSelected: 'rgba(22,119,255,0.15)',
    logoBg: 'linear-gradient(135deg, #1677ff 0%, #0958d9 100%)',
    logoColor: '#1677ff',
    textColor: '#1d1d1f',
    primaryColor: '#1677ff',
    icon: '⚡',
  },
  enterprise: {
    label: '企业版',
    sidebarBg: '#1a1a2e',
    sidebarBorder: '#2a2a4e',
    sidebarMenuHover: 'rgba(226,193,125,0.08)',
    sidebarMenuSelected: 'rgba(226,193,125,0.15)',
    logoBg: 'linear-gradient(135deg, #e2c17d 0%, #b8943e 100%)',
    logoColor: '#e2c17d',
    textColor: '#ffffff',
    primaryColor: '#e2c17d',
    icon: '👑',
  },
};

// 获取当前套餐主题（默认团队版）
export function getTierTheme() {
  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    return TIER_THEME[user.tier] || TIER_THEME.team;
  } catch {
    return TIER_THEME.team;
  }
}
