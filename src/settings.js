export const appSettings = {
  appName: import.meta.env.VITE_APP_TITLE || 'motor-admin',
  brandText: 'motor-admin',
  copyright: '(c) 2026 motor-admin',
  caseNumber: '',
  footerText: 'Built for focused operations, auditability, and secure administration.',
  footerLinks: [{ label: 'API Health', href: '/api/v1/health' }]
}

export const settingsStorageKey = 'motor-admin-ui-settings'

export const defaultPreferences = {
  version: 5,
  locale: 'zh-CN',
  theme: 'light',
  primaryColor: '#2563eb',
  layoutMode: 'side',
  transitionName: 'fade-slide',
  showTabs: true,
  tableSize: 'default',
  density: 'default',
  grayMode: false,
  colorWeakMode: false,
  fixedHeader: true,
  showLogo: true,
  showFooter: true,
  dynamicTitle: true,
  showProgress: true,
  sidebarUniqueOpened: true,
  showBreadcrumb: true,
  showGlobalSearch: true,
  showFullscreen: true
}

export const colorPresets = ['#2563eb', '#0f766e', '#7c3aed', '#dc2626', '#d97706', '#475569']
