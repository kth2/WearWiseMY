# 测试说明

| 命令 | 内容 |
| --- | --- |
| `npm run lint` | ESLint（Next.js 规则） |
| `npm run typecheck` | TypeScript 严格模式 |
| `npm test` | Vitest：词典键一致、组件无写死文字、数据库表与迁移、manifest |
| `npm run build` | 静态导出 + 生成 `out/sw.js` |
| `npm run test:e2e` | Playwright，390×844 手机视口：首次隐私提示、访客模式、四个导航、语言/单位切换并记住、隐私页、离线重新打开、无横向滚动 |

端到端测试会用 `scripts/serve.mjs` 在 4173 端口提供 `out/`，所以要先 `npm run build`。

数据库测试用 `fake-indexeddb`，每个测试用独立的数据库名。
