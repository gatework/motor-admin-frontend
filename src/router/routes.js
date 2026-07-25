import BasicLayout from '@/layouts/BasicLayout.vue'

export const publicPaths = [
  '/login',
  '/setup',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/invite'
]

export const staticRoutes = [
  {
    path: '/setup',
    name: 'Setup',
    component: () => import('@/views/setup/index.vue'),
    meta: { title: '初始化', hideInTab: true, public: true }
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/index.vue'),
    meta: { title: '登录', hideInTab: true, public: true }
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/auth/register.vue'),
    meta: { title: '注册账号', hideInTab: true, public: true }
  },
  {
    path: '/forgot-password',
    name: 'ForgotPassword',
    component: () => import('@/views/auth/forgot-password.vue'),
    meta: { title: '找回密码', hideInTab: true, public: true }
  },
  {
    path: '/reset-password',
    name: 'ResetPassword',
    component: () => import('@/views/auth/reset-password.vue'),
    meta: { title: '重置密码', hideInTab: true, public: true }
  },
  {
    path: '/invite',
    name: 'AcceptInvitation',
    component: () => import('@/views/auth/invite.vue'),
    meta: { title: '接受邀请', hideInTab: true, public: true }
  },
  {
    path: '/',
    name: 'Root',
    component: BasicLayout,
    redirect: '/dashboard',
    children: [
      {
        path: '/account/:section?',
        name: 'AccountPage',
        component: () => import('@/views/account/index.vue'),
        meta: {
          title: '个人中心',
          icon: 'UserFilled',
          hideInMenu: true,
          keepAlive: false
        }
      }
    ]
  },
  {
    path: '/403',
    name: 'Forbidden',
    component: () => import('@/views/error/Forbidden.vue'),
    meta: { title: '没有权限', hideInTab: true }
  }
]

export const notFoundRoute = {
  path: '/:pathMatch(.*)*',
  name: 'NotFound',
  component: () => import('@/views/error/NotFound.vue'),
  meta: { title: '页面不存在', hideInTab: true }
}
