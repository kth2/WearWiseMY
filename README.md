# WearWise MY

手机优先的 PWA，帮普通人回答：该买什么基础款、买多大、去哪里买、每天怎么搭。马来西亚优先（RM、公制），中文 / English。

- 无需注册（访客模式），所有资料只存在本机浏览器（IndexedDB），不收集统计数据。
- 免费、轻量：不依赖任何付费或高门槛 API。AI 功能可选，使用你自己的 key。
- 可安装到手机主屏幕，首次打开后可离线使用。

## 开发

需要 Node 22+。

```bash
npm install
npm run dev          # 开发服务器 http://localhost:3000
npm run build        # 静态导出到 out/，并生成离线 service worker
npm start            # 在 http://localhost:3000 提供 out/
```

## 检查与测试

```bash
npm run lint
npm run typecheck
npm test             # Vitest 单元测试
npm run test:e2e     # Playwright 手机尺寸端到端测试（需要先 npm run build）
```

Playwright 默认使用 `/usr/bin/google-chrome`，可用 `CHROME_PATH` 指定其他 Chrome。

## 文档

- [docs/spec.md](docs/spec.md)：规格书摘要和子阶段进度
- [docs/rules.md](docs/rules.md)：开发规则
- [docs/testing.md](docs/testing.md)：测试说明

## 部署

合并到 main 后，`.github/workflows/deploy.yml` 会自动构建并发布到 GitHub Pages：https://kth2.github.io/WearWiseMY/

本机试子路径版本：`NEXT_PUBLIC_BASE_PATH=/WearWiseMY npm run build && NEXT_PUBLIC_BASE_PATH=/WearWiseMY npm start`，打开 http://localhost:3000/WearWiseMY/。
