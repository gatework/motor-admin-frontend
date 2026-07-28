const applicationPages = [
  {
    key: 'dashboard',
    path: '/dashboard',
    name: 'DashboardPage',
    title: '仪表盘',
    icon: 'DataAnalysis',
    component: () => import('@/views/dashboard/index.vue')
  },
  {
    key: 'system.user',
    path: '/system/users',
    name: 'SystemUserPage',
    title: '用户管理',
    icon: 'User',
    component: () => import('@/views/system/user/index.vue')
  },
  {
    key: 'system.role',
    path: '/system/roles',
    name: 'SystemRolePage',
    title: '角色管理',
    icon: 'Avatar',
    component: () => import('@/views/system/role/index.vue')
  },
  {
    key: 'system.department',
    path: '/system/departments',
    name: 'SystemDepartmentPage',
    title: '部门管理',
    icon: 'OfficeBuilding',
    component: () => import('@/views/system/department/index.vue')
  },
  {
    key: 'system.permission',
    path: '/system/permissions',
    name: 'SystemPermissionPage',
    title: '权限管理',
    icon: 'Lock',
    component: () => import('@/views/system/permission/index.vue')
  },
  {
    key: 'system.log',
    path: '/system/logs',
    name: 'SystemLogPage',
    title: '系统日志',
    icon: 'Document',
    component: () => import('@/views/system/log/index.vue')
  },
  {
    key: 'system.config',
    path: '/system/config',
    name: 'SystemConfigPage',
    title: '系统配置',
    icon: 'Setting',
    component: () => import('@/views/system/config/index.vue')
  },
  {
    key: 'system.cache',
    path: '/system/caches',
    name: 'SystemCachePage',
    title: '缓存管理',
    icon: 'Coin',
    component: () => import('@/views/system/cache/index.vue')
  }
]

function routeFor(page) {
  return {
    path: page.path,
    name: page.name,
    component: page.component,
    meta: {
      title: page.title,
      icon: page.icon,
      pageKey: page.key,
      cacheName: page.name
    }
  }
}

function menuFor(page) {
  return {
    key: page.key,
    type: 'page',
    name: page.title,
    path: page.path,
    meta: {
      title: page.title,
      icon: page.icon
    },
    children: []
  }
}

const [dashboardPage, ...systemPages] = applicationPages

export const applicationRoutes = applicationPages.map(routeFor)

export const navigationMenus = [
  menuFor(dashboardPage),
  {
    key: 'system',
    type: 'catalog',
    name: '系统管理',
    path: '/system',
    meta: {
      title: '系统管理',
      icon: 'Setting'
    },
    children: systemPages.map(menuFor)
  }
]
