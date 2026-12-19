# 测试说明

| 命令 | 内容 |
| --- | --- |
| `npm run lint` | ESLint（Next.js 规则） |
| `npm run typecheck` | TypeScript 严格模式 |
| `npm test` | Vitest：词典键一致、组件无写死文字、数据库表与迁移、manifest、年龄规则、单位换算、资料选项、资料存储校验 |
| `npm run build` | 静态导出 + 生成 `out/sw.js` |
| `npm run test:e2e` | Playwright，390×844 手机视口：首次隐私提示、访客模式、四个导航、语言/单位切换、隐私页、离线、无横向滚动；5 步引导（含跳过和继续）、修改年龄与尺寸、尺寸历史与删除、英寸、体型与发型、离线看资料 |

端到端测试会用 `scripts/serve.mjs` 在 4173 端口提供 `out/`，所以要先 `npm run build`。

数据库测试用 `fake-indexeddb`，每个测试用独立的数据库名。
