# 照片：来源、授权与登记

App 里有两组照片：194 张穿搭灵感照片，和 68 张单品示意照片（T恤、牛仔裤、鞋等）。灵感照片只用于在 App 里展示穿搭风格，不用于训练任何 AI，也不和任何训练数据放在一起。

## 来源

| 来源 | 使用情况 |
| --- | --- |
| Pexels | 全部照片都来自这里（262 张）。Pexels License：可免费用于 App，不必署名（我们仍然署名）；不得暗示照片里的人认可本 App；不得原样转卖照片。 |
| Unsplash、Pixabay | 未使用。以后可加，授权同样允许 App 使用，加图时照同样方法登记。 |
| Openverse、Wikimedia Commons | 未使用：2026-12-20 两个接口都被限流。以后加图时只能用 CC0、CC BY、CC BY-SA，并照授权写署名。 |

不使用：时尚杂志照片、小红书笔记里的照片、受限的学术数据集、Pinterest 上的图片。公开能看到不代表可以重用。

这些地方只给链接，不复制、也不在 App 里加载它们的图片：

- Pinterest：每个风格的搜索链接，和用户自己贴的 Pin（官方嵌入）。
- 小红书：每个风格的搜索链接（`xhsQuery`）。手机上打开小红书 App（`xhsdiscover://search/result`），没装就打开网页版，网页版要登录才显示结果。
- 杂志：`src/data/inspiration.ts` 的 `MAGAZINES`，只链接到时尚栏目。

「近期流行」这一组风格的想法来自小红书趋势报道、杂志和 Pinterest 的 2026 预测，来源网址写在每个风格的 `trend` 里；照片仍然是 Pexels 上找的相近穿搭，不是那些网站的图片。流行会变，建议每半年检查一次。

## 选图规则

- 每张都人工看过：没有以品牌标志为主体的画面（例如招牌、印着大商标的衣服都排除），没有杂志页面。
- 男女、不同年纪都有。「女装 / 男装」按来源页标题里的字（woman、man、couple 等）分类；标题没写时，按照片里穿的衣服（男装或女装款式）标注。绝不推测年龄、族裔或身材。
- 选「男装」只显示 men 和 mixed 的照片，选「女装」只显示 women 和 mixed；某个风格没有那一类照片时显示地区备用图，不拿另一类照片补位。
- 「光头型男」只有男装。选图时看来源页的说明和画面里看得见的发型，登记表不记录发型、族裔或年龄。App 也不会从用户的照片判断发型，只有用户自己在资料里选了「光头」，今天页才会加入这些造型。
- App 不会从照片推断任何人的年龄、种族或身材，登记表也没有这些字段。
- 街拍照片的模特授权（model release）来源没有写明，登记为 `not-stated`。Pexels 的条款要求不把人放在负面情境，我们只用于风格展示。

## 登记表

`src/data/inspirationRegistry.json`，每张照片一条：

- `id`、`region`、`style`：图片编号和所属分类
- `file`、`width`、`height`：本地文件（`public/inspiration/`，竖图 900px 宽、横图 1200px 宽的 WebP，每张小于 120KB）
- `source`、`sourcePage`、`originalImageUrl`：来源网站、原图页面、原图网址
- `photographer`：来源页写的摄影师名字
- `license`、`licenseUrl`：授权名称和条款网址
- `downloadDate`：下载日期
- `shownAs`：women / men / mixed（来源标题或照片里的服装款式）
- `modelRelease`、`checks`：模特授权情况和人工检查记录

单元测试 `tests/unit/inspiration.test.ts` 会检查每条字段齐全、授权在允许名单里、文件存在且够小、没有多余字段。

## 单品示意照片

`src/data/garmentRegistry.json`，文件在 `public/items/`。字段和上面一样登记来源、摄影师、授权和下载日期，另外有：

- `catalog`：是哪一种单品（和 `src/data/catalog.ts` 的编号一致）
- `colour`：照片里那件衣服的颜色
- `side`：women / men / any，男装页面不会出现女装款式的照片

选图规则：每张都人工看过，画面以衣服为主，不以品牌标志或人脸为主体。照片只说明「这种衣服长什么样」，不是在卖的商品，页面上会写明。

颜色对不上时，照片转成黑白并加一个色点，不把衣服染成别的颜色。用户自己拍的照片永远优先。单元测试 `tests/unit/garments.test.ts` 会检查登记和文件。

## 加新图片

1. 在允许的来源找图，打开原图页面确认授权和摄影师名字。
2. 下载后转成 900px 宽 WebP（横图 1200px，每张小于 120KB），放进 `public/inspiration/<风格>-<编号>.webp`。
3. 跑 `python3 scripts/make-thumbs.py`，生成列表用的 480px 小图（`public/inspiration/sm/`）。
4. 在登记表加一条，填齐全部字段和下载日期。
5. 跑 `npm test`。

## 离线与备用图

首页灵感条的小图会预先缓存，离线也能看；其他照片（包括单品照片）第一次看时才缓存，不加重安装。列表用小图，打开风格才加载大图。一种尺寸加载不了时先换另一种，都不行才显示 `public/fallback/` 里该地区的本地备用图。
