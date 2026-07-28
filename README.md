# motor-admin frontend

Vue 3 + Vite + Element Plus SPA。

前端消费 Devise JWT `Authorization` 响应头，不实现自定义 refresh token、MFA、角色
切换或身份代入。JWT 到期前会提示用户，确认后调用 Devise 保护的续期接口并接收新的
响应头令牌。页面组件和路由由前端静态注册，登录身份、菜单、页面可见性和业务能力从
`/api/v1/auth/context` 获取；该投影只负责交互体验，实际授权始终以后端 CanCanCan
为准。

当前系统页面包含用户、角色、部门、权限、日志、配置和受控缓存管理；个人中心提供资料、邮箱/
手机号验证修改、密码修改和单个 API Key。公开账号页面覆盖注册、邮箱确认、重发确认、
接受邀请、密码找回与密码重置；用户管理页提供管理员邀请、在线用户查看和踢出。

```bash
npm ci
npm run lint
npm test -- --run
npm run build
```
