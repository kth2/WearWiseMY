# 测试说明

| 命令 | 内容 |
| --- | --- |
| `npm run lint` | ESLint（Next.js 规则） |
| `npm run typecheck` | TypeScript 严格模式 |
| `npm test` | Vitest：词典键一致、组件无写死文字、数据库表与迁移、manifest、年龄规则、单位换算、资料选项、资料存储校验；1C 清单、搜索、尺码建议、购物存储；1D 尺码检查（平铺 ×2、各版型宽松量、偏紧优先、数据不足、参考衣服、鞋码、最合适尺码）；1E 每条搭配规则、评分归一化、生成搭配、场合缺什么、衣橱存储与删除不留残留、统计、颜色相近算已有；1F 导出导入一致（含照片）、删除后无残留、API key 不在导出文件、各 AI 服务的请求与回复格式、验证失败退回规则；1G 图片登记表字段齐全、只用允许的授权、文件存在且小于 120KB、无年龄/种族/身材字段、五大类都有风格和照片、男女都有、Pinterest 网址解析与收藏 |
| `npm run build` | 静态导出 + 生成 `out/sw.js` |
| `npm run test:e2e` | Playwright，390×844 手机视口：首次隐私提示、访客模式、四个导航、语言/单位切换、隐私页、离线、无横向滚动；5 步引导（含跳过和继续）、修改年龄与尺寸、尺寸历史与删除、英寸、体型与发型、离线看资料；1C 清单与搜索链接、购物清单；1D 上衣尺码表（平铺必选、判定、最合适、参考衣服）、鞋码、从单品进入尺码检查；1E 快速添加、衣橱统计、穿着记录、修改删除、每日搭配、天气（模拟 Open-Meteo，含失败）、婚宴缺什么；1F 导出 → 全部删除 → 导入、拒绝别的文件、没有 AI 时问 AI、模拟 Gemini（测试连接、解释、回复格式不对时退回）、离线打开衣橱和资料页；1G 首页五张真实照片、灵感页分区与筛选、风格页署名、来源与授权页 59 张、Pinterest 搜索链接与收藏、点了才加载嵌入（模拟 Pinterest 脚本）、离线隐藏嵌入、图片加载失败用备用图、离线首页照片仍显示 |

端到端测试会用 `scripts/serve.mjs` 在 4173 端口提供 `out/`，所以要先 `npm run build`。

数据库测试用 `fake-indexeddb`，每个测试用独立的数据库名。

## 1D 结果（2026-12-20）

- `npm run lint`、`npm run typecheck`：无错误
- `npm test`：13 个文件 298 个测试通过
- `npm run build` 后 `npm run test:e2e`：15 个测试通过

## 1E 结果（2026-12-20）

- `npm run lint`、`npm run typecheck`：无错误
- `npm test`：15 个文件 354 个测试通过
- `npm run build` 后 `npm run test:e2e`：18 个测试通过

## 1F 结果（2026-12-20）

- `npm run lint`、`npm run typecheck`：无错误
- `npm test`：17 个文件 373 个测试通过
- `npm run build` 后 `npm run test:e2e`：23 个测试通过（AI 服务用模拟回复，没有用真的 key 测过）

## 1G 结果（2026-12-20）

- `npm run lint`、`npm run typecheck`：无错误
- `npm test`：18 个文件 392 个测试通过
- `npm run build` 后 `npm run test:e2e`：29 个测试通过（Pinterest 嵌入用模拟脚本，真实嵌入需联网在手机上看）

## 买这个造型结果（2026-12-20）

- `npm run lint`、`npm run typecheck`：没有错误
- `npm test`：19 个文件，405 个测试全部通过（另外检查了每个风格的单品数据、搜索词和购物清单规格）
- `npm run build` 后跑 `npm run test:e2e`：31 个测试全部通过
