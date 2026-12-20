# 灵感图库：来源、授权与登记

1G 的灵感照片只用于在 App 里展示穿搭风格，不用于训练任何 AI，也不和任何训练数据放在一起。

## 来源

| 来源 | 1G 使用情况 |
| --- | --- |
| Pexels | 已使用（59 张）。Pexels License：可免费用于 App，不必署名（我们仍然署名）；不得暗示照片里的人认可本 App；不得原样转卖照片。 |
| Unsplash、Pixabay | 未使用。以后可加，授权同样允许 App 使用，加图时照同样方法登记。 |
| Openverse、Wikimedia Commons | 未使用：2026-12-20 两个接口都被限流。以后加图时只能用 CC0、CC BY、CC BY-SA，并照授权写署名。 |

不使用：时尚杂志照片、受限的学术数据集、Pinterest 上的图片（Pinterest 只用搜索链接和官方嵌入）。公开能看到不代表可以重用。

## 选图规则

- 每张都人工看过：没有以品牌标志为主体的画面（例如招牌、印着大商标的衣服都排除），没有杂志页面。
- 男女、不同年纪都有。「女装 / 男装」按来源页标题里的字（woman、man、couple 等）分类；标题没写时，按照片里穿的衣服（男装或女装款式）标注。绝不推测年龄、族裔或身材。
- 选「男装」只显示 men 和 mixed 的照片，选「女装」只显示 women 和 mixed；某个风格没有那一类照片时显示地区备用图，不拿另一类照片补位。
- App 不会从照片推断任何人的年龄、种族或身材，登记表也没有这些字段。
- 街拍照片的模特授权（model release）来源没有写明，登记为 `not-stated`。Pexels 的条款要求不把人放在负面情境，我们只用于风格展示。

## 登记表

`src/data/inspirationRegistry.json`，每张照片一条：

- `id`、`region`、`style`：图片编号和所属分类
- `file`、`width`、`height`：本地文件（`public/inspiration/`，600px 宽 WebP，平均约 33KB）
- `source`、`sourcePage`、`originalImageUrl`：来源网站、原图页面、原图网址
- `photographer`：来源页写的摄影师名字
- `license`、`licenseUrl`：授权名称和条款网址
- `downloadDate`：下载日期
- `shownAs`：women / men / mixed（来源标题或照片里的服装款式）
- `modelRelease`、`checks`：模特授权情况和人工检查记录

单元测试 `tests/unit/inspiration.test.ts` 会检查每条字段齐全、授权在允许名单里、文件存在且够小、没有多余字段。

## 加新图片

1. 在允许的来源找图，打开原图页面确认授权和摄影师名字。
2. 下载后转成 600px 宽 WebP（质量约 68），放进 `public/inspiration/<风格>-<编号>.webp`。
3. 在登记表加一条，填齐全部字段和下载日期。
4. 跑 `npm test`。

## 离线与备用图

首页的五张照片会预先缓存，离线也能看；其他照片第一次看时才缓存（不加重安装）。照片加载不了时，显示 `public/fallback/` 里该地区的本地备用图。
