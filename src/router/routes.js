import BasicLayout from '@/layouts/BasicLayout.vue'
import { applicationRoutes } from '@/router/navigation'

export const publicPaths = [
  '/login',
  '/register',
  '/confirm-account',
  '/accept-invitation',
  '/forgot-password',
  '/reset-password'
]

export const staticRoutes = [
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
    path: '/confirm-account',
    name: 'ConfirmAccount',
    component: () => import('@/views/auth/confirm-account.vue'),
    meta: { title: '确认邮箱', hideInTab: true, public: true }
  },
  {
    path: '/accept-invitation',
    name: 'AcceptInvitation',
    component: () => import('@/views/auth/accept-invitation.vue'),
    meta: { title: '接受邀请', hideInTab: true, public: true }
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
    path: '/',
    name: 'Root',
    component: BasicLayout,
    redirect: '/dashboard',
    children: [
      ...applicationRoutes,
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
      },
      {
        path: '/external/iframe/:menuKey',
        name: 'ExternalIframePage',
        component: () => import('@/views/external/iframe.vue'),
        meta: {
          title: '内嵌页面',
          hideInMenu: true,
          iframeMenu: true
        }
      }
    ]
  },
  {
    path: '/403',
    name: 'Forbidden',
    component: () => import('@/views/error/Forbidden.vue'),
    meta: { title: '没有权限', hideInTab: true }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/error/NotFound.vue'),
    meta: { title: '页面不存在', hideInTab: true }
  }
]

export const notFoundRoute = staticRoutes.at(-1)
