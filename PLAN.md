Wiki 百科网站架构（MongoDB + Nuxt + Vue + Cloudflare worker /page）

技术栈：前端：Vue (建议 Nuxt3 做 SSR/SEO)；后端：Node.js（Fastify / NestJS / Express）；数据库：MongoDB；可选全文搜索：Meilisearch / Elastic / Typesense；部署：Cloudflare worker/page前置代理和做web服务器，tunnel做内网连接，HomelabVM做MongoDB数据库

⸻

1. 概览

网站名称：猴子都能懂的开发者百科
网站地址：monkeyknows.wiki
目标：构建一个用于存储、检索、编辑和展示条目的技术类百科类网站（适用于GitHub所有开源项目，或者其他开源项目，开发者包、软件包、前端项目包、后端项目包、开源项目、使用语言、作者条目等）。重点是结构化元数据 + 可编辑条目 + 稳定的内链与版本管理。

核心要素：
 • 条目（Entry）为主单位，可包含 infobox（结构化字段）、若干内容区段（Markdown/RichText）和关系（关联其它条目）
 • 版本控制与审计（history）
 • 内链、自动生成目录（TOC）与解析 [[Internal Link]] 语法
 • 强大的搜索（关键词、标签、筛选）
 • 权限系统（游客/注册用户/编辑/管理员）
 • DMCA/版权合规与下架流程

⸻

2. 技术选型建议（理由）
 • MongoDB：模式灵活，适合半结构化的条目（infobox + 多变 sections），并且易于存储版本历史（document clone）
 • Node.js：生态成熟，方便与 Vue 配合。推荐 Fastify（高性能）或 NestJS（结构化、模块化）
 • Vue / Nuxt3：SEO/SSR 支持，适合内容类站点；前端组件化实现 infobox、TOC、内链渲染
 • 全文搜索引擎（Meilisearch/Typesense）：比 Mongo 的 text search 更快、更好做排名与联想
 • CDN（Cloudflare/Akamai）：加速静态资源与封面图像
 • Object Storage（S3/R2）：存放用户上传的封面/媒体（如果允许）

⸻

3. 高层架构图（文字版）

User <-> CDN (assets)
      ↕
    Frontend (Nuxt SSR) -- REST/GraphQL --> Backend (Fastify/Nest) -> MongoDB
                                           -> Search Service (Meili)
                                           -> Object Storage (S3)
                                           -> Auth Service (JWT / OAuth)
                                           -> Worker Queue (BullMQ / RabbitMQ)

⸻

4. 数据模型（Mongo Collections & 模式示例，这里字段都是一些简单的设计，实际开发时候更复杂，需要你补充更多字段和完整的数据结构。）

4.1 entries 集合（核心）

结构化字段需要补充，一个json，包含（名称、作者、语言、类型、许可协议、star、版本、同类对比、依赖拓扑关系、适用场景、可靠指数、安全风险、文档地址、官网地址、论坛地址、教程视频地址、用户项目评价等等更多资源信息字段）

4.2 versions 集合（可选，把历史放到单独集合）

{
  "_id": "ObjectId",
  "entry_id": "ObjectId",
  "version": 12,
  "diff": { ... } ,
  "snapshot": { ... } ,
  "created_by": "userId",
  "created_at": ISODate
}

4.3 users / roles
 • users：basic profile, email, hashed password
 • roles：enum: guest / user / editor / admin
 • permissions：基于角色或基于资源的 ACL

4.4 tags / categories / publishers
 • tags 集合用于快速聚合

⸻

1. API 设计（RESTful / GraphQL）

公共接口（示例）
 • GET /api/entries/:slug — 获取条目（可指定 fields, ?v=version）
 • GET /api/entries?id=...&q=... — 搜索/过滤
 • POST /api/entries — 新建条目（需 auth + 权限）
 • PATCH /api/entries/:id — 更新（创建新版本）
 • GET /api/entries/:id/versions — 版本列表
 • POST /api/entries/:id/revert — 回滚
 • POST /api/upload — 上传封面（如果允许）
 • POST /api/report — 举报 / DMCA 下架申请

管理接口
 • GET /api/moderation/reports
 • POST /api/moderation/action — 下架/隐藏/恢复

搜索服务
 • GET /api/search?q=...&type=manga&tags=... => Proxy 到 Meilisearch 的查询

⸻

6. 编辑器与内容处理

编辑器选择
 • 推荐使用 TipTap（基于 ProseMirror）或 Markdown 编辑器（SimpleMDE / Toast UI）
 • 支持：内链（[[…]]）插入、表格、图片、引用

存储策略
 • 编辑提交 -> 后端生成渲染的 HTML（服务器端渲染或者在前端渲染）
 • 存 Markdown 原文在 sections[].content，以便版本 diff 与回滚

内链解析
 • 在保存或渲染阶段，解析 [[条目名]] 转为 /wiki/:slug 链接
 • 对未命中的内链可以显示为“未创建条目”并提供一键创建

TOC 自动生成
 • 基于 Markdown 标题生成目录（前端渲染）

⸻

7. 版本管理与审计
 • 每次保存创建一个新版本（increment version）
 • versions 存储 diff 或完整 snapshot（tradeoff：storage vs compute）
 • 需支持：比较版本(diff)、回滚、查看某版本历史
 • 审计日志（谁在什么时候做了什么）存到单独 audit_logs 集合

⸻

8. 搜索架构

推荐使用 Meilisearch 或 Typesense：
 • 同步策略：后端写入 Mongo 后，异步通过 Worker 推送到 Search 引擎（确保最终一致）
 • 支持：模糊搜索、前缀匹配、权重（title > tags > content）、过滤（type、tags）
 • 搜索建议（Autocomplete/Instant）需要专门索引字段

⸻

9. 权限与审核流程
 • 角色分级：guest → user → editor → admin
 • user：可提出编辑（需要审批或直接生效，取决策略）
 • editor：可直接编辑与合并
 • admin：管理权限
 • 推荐流程：普通用户提交的编辑进入 Review 队列，编辑/管理员审查后合并

⸻

10. 安全与合规
 • 输入过滤 / XSS 防御（markdown -> sanitize）
 • 上传文件白名单（只允许封面图片），启用病毒扫描（可选）
 • CSRF、Rate limit、IP 阻断
 • DMCA/版权下架流程：提供 POST /api/report 接口，管理员处理并可记录 takedown
 • 日志和监控（Elasticsearch + Kibana 或 Datadog / Grafana）

⸻

11. 性能、缓存和 CDN
 • 页面 SSR 后通过 CDN 缓存 (Cache-Control, ETag)
 • 对热门条目生成静态页面或 ISR（增量静态再生）
 • API 缓存（Redis）用于高频读取：entry meta、热门列表
 • Meilisearch 保持内存与索引优化

⸻

12. 异步任务与队列

使用 BullMQ/Redis 或 RabbitMQ：
 • 将写入后的搜索索引更新加入队列
 • 处理封面缩略图生成、第三方同步、通知推送

⸻

13. 部署与运维
 • 不容器化：部署网站本体到cloudflare page 或者worker。
 • 数据库使用mongoDB，在Homelab VM
 • 数据备份：MongoDB 定期备份 + 增量备份（hot snapshot）
 • 灾备：跨区备份
 • CI/CD：GitHub Actions / GitLab CI => 流水线部署

⸻

1. 可扩展性 / 多语言
 • 多语言支持：entry 中增加 locales 字段或为每个语言建立独立文档
 • i18n：前端使用 vue-i18n
 • 若站点用户多，考虑 shard Mongo 或读写分离

⸻

15. 运营相关（非技术但重要）
 • 提供清晰的版权声明与投诉渠道
 • 用户激励：贡献积分、待审核的贡献计数、贡献者页
 • 数据导入工具：支持 CSV / JSON 批量导入（需权限）

⸻

16. 示例时间线（MVP）

第 0-2 周：需求确认、数据模型、仓库初始化

第 2-6 周：基础 CRUD、前端展示（SSR）、条目信息页、搜索基础

第 6-8 周：编辑器集成、版本管理、内链解析

第 8-10 周：权限/审核流程、搜索优化、缓存/CDN 配置

第 10+ 周：监控、备份、运维优化、多语言、用户运营功能

⸻

17. 附录：常见实现细节 & 代码片段

slug 生成建议

function genSlug(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

内链解析（简化）

const linkPattern = /\[\[(.+?)\]\]/g;
content.replace(linkPattern, (m, name) => {
  const slug = genSlug(name);
  return `<a href="/wiki/${slug}">${name}</a>`;
});

⸻
可以，这种架构是 完全可行、常见、而且 非常推荐 的做法。你的思路本质上就是：

用户 → Cloudflare（Worker + Zero Trust Tunnel）→ Homelab VM → 返回内容

它的优点是安全、高性能、低成本，而且隐藏了你的真实公网 IP。下面把完整可行架构 & 注意点讲清楚。

⸻

✅ 你要的架构：Cloudflare Worker + Cloudflare Tunnel + Homelab VM

🧩 架构流程示意

用户浏览器
     ↓ (HTTPS)
Cloudflare CDN （缓存/防火墙）
     ↓
Cloudflare Worker （逻辑、鉴权、路由）
     ↓
Cloudflare Tunnel （Argo Tunnel）
     ↓
Homelab 虚拟机中的 Web 服务
     ↓
返回内容到用户

⸻

✅ 这套方案的优势

1. 无需暴露 Homelab 公网 IP

Tunnel 建立 出站连接 到 Cloudflare，公网不需要开放任何端口
→ 家宽 / 运营商 CGNAT / 防火墙都 没有问题。

2. Worker 可以做前置逻辑

你可以在 Worker 做：
 • 鉴权（Auth0 / JWT）
 • API 路由拆分
 • Rate Limit
 • 反爬虫
 • HTML 重写、SEO 注入
 • GraphQL 或 BFF 层

Worker 就像一个智能反向代理。

3. 隧道可以连多个 VM / 多个服务

你可以创建多个 tunnel route：

api.xxx.com → homelab vm1:3000
img.xxx.com → homelab vm2:8080
wiki.xxx.com → homelab vm3:4000

4. 性能不差，而且 CDN 缓存可以抵消延迟

如果你 Worker 前面开了 Cache (Cache Everything)，静态请求甚至不会访问 Homelab。

5. 安全性极高
 • Homelab 不暴露
 • Worker 可以验证 token 后才允许走 Tunnel
 • CF Zero Trust 可以加 identity-based 访问

⸻

✅ 最佳实践配置

① Homelab VM 安装 Tunnel 客户端

cloudflared tunnel create mywiki
cloudflared tunnel route dns mywiki wiki.example.com

配置服务地址：

cloudflared tunnel run mywiki \
 --url <http://localhost:3000>

② Worker 作为 “智能代理”

示例 Worker：

export default {
  async fetch(request) {
    const url = new URL(request.url);

    // 鉴权、检查签名、验证 cookie 等
    // 可以在这里完成

    // 将请求转发给你的 homelab 服务
    const newUrl = `https://mywiki-tunnel.example.workers.dev${url.pathname}`;
    return fetch(newUrl, request);
  }
}

你也可以：
 • Worker 做多路由，比如 /api /img /search
 • Worker 做缓存策略
 • Worker 做 HTMLRewriter 注入 meta / script

⸻

✅ 生产级架构建议（强烈推荐）

1. Worker 内部不要硬编码 tunnel 域名

用环境变量：

HOMELAB_URL = "<https://xxx.cfargotunnel.com>"

2. 所有 API 请求走 Worker（不要直连 Tunnel）

为什么？
 • Worker 可以 rate limit、缓存、WAF、JWT 验证
 • Tunnel 直接暴露给外界较危险

3. Homelab 服务不要加公网证书

Tunnel 已经 TLS 加密，没必要再申请 Let’s Encrypt。

4. Worker 做 Cache，降低 homelab 负载

例如：

const cache = caches.default;
let res = await cache.match(request);
if (!res) {
  res = await fetch(HOMELAB_URL + url.pathname);
  res = new Response(res.body, res);
  res.headers.set("Cache-Control", "public, max-age=600");
  event.waitUntil(cache.put(request, res.clone()));
}
return res;

⸻

❗可能的坑（我提前帮你避开）

1. Tunnel 默认不支持 WebSocket？

→ 支持！

只要你 worker 不修改 body。不要用 HTMLRewriter 处理 WS 路径。

2. 大文件上传

Tunnel 单次请求默认 ~100MB
需要用 R2 + Signed URL 解决。

3. Your VM 在内网没有 HTTPS？

没关系
→ cloudflared 和 Cloudflare 之间是加密的。
→ 内网不需要 HTTPS。

4. 你想绑定多个路径到不同服务？

可以用 Worker 做 router：

/api/*→ vm1
/img/* → vm2
/wiki/* → vm3

⸻

🎯 结论：你的做法就是 Cloudflare 官方推荐方案

你的方案：

Homelab VM 部署网站 → CF Tunnel → CF Worker 代理 → 用户访问

是完全正确的架构，而且是：
 • 安全
 • 稳定
 • 可伸缩
 • 不暴露公网
 • 零入侵家用网络

可以放心大胆用。

⸻⸻⸻⸻
更新需求11-25：
创建新wiki
点击按钮创建新的wiki条目，在前端进入创建新wiki条目子页面，这个页面是一个完整的表格，针对目前详情页的数据结构，映射这个页面的表格，详情页的标题和模块是固定的，在这个页面是固定的标题，内容都是输入框需要用户填写内容，除了必要信息是必须填写的，其他都是选填项目，用户提交的时候，前端根据这个填写的表格，生成对应的json数据文件，连带用户信息，用户等级权限信息，加上新创建的wiki条目json数据，发送给CF的worker后端对应的API，worker根据用户账号的权限判断，如果是管理员角色，则直接把json数据，插入mongoDB数据库（本地环境是jsonDB文件），如果是user角色，则这个请求，转化为GitHub repo的pr，提交给指定的repo中（repo部分后面会单独说明），当repo的pr被管理者通过，会通过GitHub action再次请求后端，后端接收后把这个通过json数据插入mongoDB数据库中。

用户账号角色和权限
需要在user表中，增加字段，标记注册用户的角色权限，目前只需要2个，管理员admin和普通用户user，管理员权限的用户，编辑或者创建新的wiki数据，可以直接把数据插入数据库，user用户，编辑或者创建新的wiki数据，后端需要把用户数据转发给GitHub pr，来在repo上进行审核，审核通过后，action会自动把请求发给后端，后端插入数据库。用户权限必须由数据库管理员单独操作变更用户的角色类型，默认所有创建的新用户都是user角色，只有作为数据库开发者可以修改数据库角色变更为admin。对应mongoDB，后端会操作2个DB用户账号，一个有编辑数据权限，一个只能查看数据，对应不同API，有编辑需要的使用DB的编辑权限账号，如果只需查看数据的则只使用DB的查看数据权限的用户。

GitHub repo
后续会创建一个新的公开repo，从后端接收所有pr请求，pr有创建新wiki数据的，有编辑wiki数据的，这些请求，我希望后端提pr的时候都携带固定tag，方便repo管理来进行识别，我建议在当前项目创建一个repo目录，把GitHub需要的操作和逻辑代码都写在里面，方便后续我在repo上进行操作，除了repo的基本配置，还要有action的代码，需要打通CF worker后端和repo的交互通信，注意公开repo，所以关键信息必须隐藏，不能暴露到公网。

提PR的数据格式
创建新的wiki，需要把前端传递给后端的json数据，完整添加到pr中，方便后续action再传递给后端。
编辑wiki数据，前端变更的数据信息，和前端获取的完整数据信息，发送给后端后，后端需要创建2次pr，第一次是原始完整信息（做好标记repo默认自动通过）把这个commit 的文件地址发给后端，后端开始第二次是变更数据信息，专门对比修改第一次的完整信息这样2个pr就可以实现repo的文件对比，主要是为了可视化方便，第二次是真正的数据变更，管理通过pr，然后触发action，把变更数据通过json发送给后端，后端再插入到mongoDB中。

编辑数据
同理，首先是前端页面上，点击编辑按钮后，会把当前wiki数据，转化为表格表单，用户修改其中部分信息，然后进行提交，后端判断如果是管理员用户，则直接插入覆盖数据到mongoDB；如果是user，想编辑数据，则必须走上面提到的GitHub，提交pr的流程。

前端页面补充
增加用户详情页，用户详情页，标记用户角色，用户编辑或者创建的wiki数据，以及如果是提交pr审核，具体pr的地址信息。用户可能会创建多个数据，所以历史记录需要支持翻页功能，并支持搜索功能。
详情页支持用户自己编辑用户头像，项目需要创建一个默认用户头像图片，作为系统默认，用户可以自己上传用户头像，CF worker需要绑定R2文件管理，把用户上传的头像图片保存到对应的R2桶对应的地址中（r2按照时间分类目录），并且把用户头像地址存储到D1数据库对应用户表中，方便项目加载用户头像。
用户如果已经登录，在导航栏增加Create Entry按钮，方便用户增加新的wiki条目。
测试账号
在本地开发sqlite中创建一个测试账号，在README文件中标记账号和密码，给这个测试账号增加一些初始化数据，来帮助后续的测试和开发。

这里涉及很多worker的API，我需要你详细分析我的需求，创建多个新的API，来实现这几个复杂的功能，最后，在项目根目录创建一个api的MD文件，列出整个项目所有API。
⸻⸻⸻⸻
更新需求11-26：
我在构建一个wiki项目，具体参考@README.md 。现在需要你帮我增加几个功能：1.给前端页面的footer，增加一个RSS订阅的按钮，给网站前端增加RSS订阅的功能。2.需要给网站项目增加一个大功能，多语言i18N。使用nuxt成熟的多语言组件，首先在导航栏显示多语言的切换按钮；路由方面，我希望保持当前路由结构为默认en，增加其他语言的路由，比如现在默认是<http://localhost:3000/wiki/wiki-entry-88> 这是英文，如果增加中文，我希望是<http://localhost:3000/cn/wiki/wiki-entry-88> 如果是其他语言，以此类推，总结就是路由设计上，主域名不变，后面文件路径不变，但是通过不同语言路由前缀，路由到不同语言；对于多语言内容上，我需要你给数据文件的数据结构，增加一个语言字段，给wiki条目标记语言类型，后续，我可能会把不同语言的条目内容，放到mongoDB中同一个DB下，不同collection，来区分不同语言；后端api数据查询也需要增加语言字段；目前测试数据文件db.json需要给每条数据增加一个新的字段，我建议你阅读这个文件的结构，创建一个增加新字段的脚本，用这个脚本来进行新字段的添加，需要确保每条测试数据都添加了正确的字段内容，字段内容在脚本中，让我自己编辑，比如目前需要的多语言字段，我需要给数据增加某种语言的字段，之后可能还需要整体添加别的字段，保留这个脚本到tests目录，因为只是本地临时开发用用。3.开发完，我需要你根据db.json的数据结构，增加一个新的脚本，用来给db.json增加新的数据，不影响已有数据，这个脚本目的是新增测试数据，需要每种语言都添加新的数据，内容在脚本中可以编辑，这样我可以隔离db.json文件，确保只增加数据，而不用影响已有数据。4.需要支持的多语言是：英文、法语、中文、日语、汉语、西班牙语、意大利语、俄语。5.我上面的需求需要进一步完善开发细节，再进行开发>>
