# proxy-rules

个人自用的 Loon / Quantumult X 规则与插件集合。分流、去广告、自动签到，开箱导入即用。

![Loon](https://img.shields.io/badge/Loon-3.5.1%2B-blue?style=flat-square)
![Quantumult X](https://img.shields.io/badge/Quantumult%20X-supported-green?style=flat-square)
![Platform](https://img.shields.io/badge/Platform-iOS%20%2F%20tvOS-lightgrey?style=flat-square)

## 功能特点

- **分流规则**：Muse、GitHub、YouTube、Twitter/X、TikTok、Telegram，Loon 与 Quantumult X 双格式
- **去广告插件**：51吃瓜、中国移动、钉钉、红果短剧，只去广告，不解锁任何付费功能
- **自动签到**：一点万象每日自动签到，带开关，可随时关停
- **双链接**：每个文件同时提供 GitHub Raw 和 jsDelivr 镜像，Raw 拉不动时换镜像

## Loon 插件

导入方法：Loon → 配置 → 插件 → 右上角 + → 从链接导入，粘贴链接。

| 名称 | 说明 | Raw 链接 | jsDelivr 镜像 |
| --- | --- | --- | --- |
| 51吃瓜去广告 | 去除页面广告块，需 MitM（51cg1.com） | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/51cg-AdBlock.plugin) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/51cg-AdBlock.plugin) |
| 中国移动去广告 | 纯规则拦截广告/统计域名，无需 MitM | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/ChinaMobile-AdBlock.plugin) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/ChinaMobile-AdBlock.plugin) |
| 钉钉去广告 | 拦截广告 SDK 与开屏图 | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/DingTalk-AdBlock.plugin) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/DingTalk-AdBlock.plugin) |
| 一点万象自动签到 | 每日 00:01 自动签到，带自动签到/抓取参数开关 | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/MixcSignin.plugin) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/MixcSignin.plugin) |
| 锅圈食汇签到与积分任务 | 每日 08:20 自动签到+积分任务，带自动任务/抓取凭证开关 | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/GQSH.plugin) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/GQSH.plugin) |
| Apple News 双语翻译 | 去广告+中英双语对照，参数可调 | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/AppleNewsBilingual.plugin) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/AppleNewsBilingual.plugin) |
| 拼多多打卡 | 每日 08:18 自动打卡，带自动打卡/抓取凭证开关 | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/PDDDK.plugin) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/PDDDK.plugin) |
| YouTube 自动增强 | 去广告、自动最高画质、Shorts 过滤、简体字幕翻译 | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/YouTubeEnhance.plugin) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/YouTubeEnhance.plugin) |
| 酷我音乐增强 | 解锁会员权限、支持切换音质（最高无损）；每 6 小时同步作者源模块与脚本 | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/kuwo.plugin) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/kuwo.plugin) |

## Loon 分流规则

导入方法：Loon → 配置 → 远程规则 → + → 粘贴链接，策略选自己的节点组。

| 名称 | 说明 | Raw 链接 | jsDelivr 镜像 |
| --- | --- | --- | --- |
| Muse | muse.ai / meta.ai 等走美国节点，放在 AI 规则上面 | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/Muse.list) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/Muse.list) |
| PCDN 拦截 | 拦截 B 站 PCDN 上传域名，策略选 REJECT | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/PCDN-Block.list) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/PCDN-Block.list) |

## Quantumult X 分流规则

导入方法：圈X → 分流 → 引用 → 右上角 + → 粘贴链接，策略选自己的代理策略组。

| 名称 | 说明 | Raw 链接 | jsDelivr 镜像 |
| --- | --- | --- | --- |
| Muse | muse.ai / meta.ai 等，策略选美国节点组，放在 AI 规则上面 | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/Muse-QX.list) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/Muse-QX.list) |
| GitHub | github.com / githubusercontent / npm 等全套 | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/GitHub.list) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/GitHub.list) |
| YouTube | youtube.com / googlevideo 等 | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/YouTube.list) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/YouTube.list) |
| Twitter | twitter.com / x.com / twimg 等 | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/Twitter.list) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/Twitter.list) |
| TikTok | tiktok 国际版域名，节点选美国或 TCP 类 | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/TikTok.list) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/TikTok.list) |
| Telegram | 域名 + 官方 IP 段 | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/Telegram.list) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/Telegram.list) |
| 红果短剧去广告 | 拦截穿山甲广告 SDK，策略选 Reject，放最上面 | [导入](https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/HongGuo-AdBlock.list) | [导入](https://cdn.jsdelivr.net/gh/ytu543323-rgb/proxy-rules@main/HongGuo-AdBlock.list) |

## 说明

- 本仓库为个人自用整理，仅供学习交流。
- 去广告类插件只做广告拦截，不解锁会员、不绕过付费。
- GitHub 分流规则源自 MagicRule；一点万象签到脚本源自 ZenmoFeiShi/Qx；51吃瓜去广告由 Egern 配置转换。
- jsDelivr 有缓存，文件刚更新时镜像可能延迟几分钟到几小时。
- 酷我音乐插件订阅地址与脚本文件均托管在本仓库；GitHub Actions 每 6 小时检查并同步作者的 Surge 模块和 JS 脚本，转换成功后更新本仓库 Raw 文件。Loon 只需订阅本仓库的 `kuwo.plugin`。
