# motor-admin-frontend

Vue 3 + Vite 前端，配套 `backend/` Rails API。

## 技术栈

- Vue 3
- Vite
- Element Plus
- Pinia
- Vue Router
- Axios
- ECharts
- Vitest
- ESLint + Prettier

## 常用命令

```bash
npm ci
npm run dev
npm run format:check
npm run lint
npm test -- --run
npm run build
npm run quality
```

本地联调默认通过 Vite proxy 访问后端：

```bash
VITE_API_PROXY_TARGET=http://localhost:3000 npm run dev -- --port 5173
```

## 已恢复的前端能力

- 登录、邀请/公开注册、图形验证码、邮件找回密码、MFA、刷新 token、角色切换和身份代入退出。
- 仪表盘、系统用户、用户邀请、角色、部门、访问控制、配置中心、在线会话、运行监控和消息分发。
- 账号中心资料维护、安全日志、完整通知列表与分类偏好、邮箱/手机号验证码修改、密码修改。
- Header 通知入口，支持未读数、通知列表、单条已读、全部已读和 `targetPath` 跳转。
- 共享 CRUD 基座：`CrudPage`、`ProTable`、`SearchForm`、`DataTable`、`CrudDrawer`、`CrudForm`、`DetailDrawer`、`ExportButton`。

## 契约验证

`tests/api-contract.test.js` 使用 mock 的 `request` 封装校验高风险前端 API wrapper，覆盖认证、账户验证码/通知、配置测试、用户身份代入和角色数据权限等后端路由与 payload 命名。系统页面只声明 `usePageAccess()` 动作键，根目录 `script/check-contracts` 会确认这些动作都由后端权限注册表提供。

## 目录

```text
src/
├── api/          # 后端 API 封装
├── components/   # 通用组件与 CRUD 组件
├── composables/  # 共享状态逻辑
├── layouts/      # 后台布局
├── router/       # 静态路由、动态组件白名单
├── stores/       # Pinia store
├── styles/       # 全局样式
├── utils/        # 工具函数
└── views/        # 页面
```

permission store 消费 `/auth/context` 的 `identity/authorization/session` 分组。动态导航只使用
`src/router/componentMap.js` 中声明的组件白名单，不执行后端返回的任意组件路径；页面
动作从菜单节点 `actions` 解析后端 endpoint key，行操作再叠加服务端 `actionPolicies`。
