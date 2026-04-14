# 发布指南

本文档说明如何将 `@gangdai/eruda-trigger` 发布到 npm。

## 前置条件

1. **npm 账号**：确保你有 npm 账号，如果没有请在 [npmjs.com](https://www.npmjs.com/) 注册
2. **npm 登录**：在本地登录 npm 账号

```bash
npm login
```

3. **配置 npm 源**：确保使用官方 npm 源

```bash
npm config get registry
npm config set registry https://registry.npmjs.org/
```

## 发布步骤

### 1. 更新版本号

```bash
npm version patch  # 补丁版本
npm version minor  # 次版本
npm version major  # 主版本
```

### 2. 构建项目

```bash
pnpm build
```

### 3. 类型检查和 lint

```bash
pnpm type-check
pnpm lint
```

### 4. 发布到 npm

```bash
pnpm publish
```

### 5. 创建 Git 标签

```bash
git tag v1.0.0
git push origin v1.0.0
```

## 发布检查清单

- [ ] 更新版本号
- [ ] 运行 `pnpm build` 构建成功
- [ ] 运行 `pnpm type-check` 无错误
- [ ] 运行 `pnpm lint` 无错误
- [ ] 确认 npm 已登录
- [ ] 执行 `pnpm publish`
- [ ] 验证 npm 包页面：https://www.npmjs.com/package/@gangdai/eruda-trigger
- [ ] 创建 Git 标签并推送

## 撤销发布

```bash
npm unpublish @gangdai/eruda-trigger@<version>
```
