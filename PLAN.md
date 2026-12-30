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
我在构建一个wiki项目，具体参考@README.md 。现在需要你帮我增加几个功能：1.给前端页面的footer，增加一个RSS订阅的按钮，给网站前端增加RSS订阅的功能。2.需要给网站项目增加一个大功能，多语言i18N。使用nuxt成熟的多语言组件，首先在导航栏显示多语言的切换按钮；路由方面，我希望保持当前路由结构为默认en，增加其他语言的路由，比如现在默认是<http://localhost:3000/wiki/wiki-entry-88> 这是英文，如果增加中文，我希望是<http://localhost:3000/cn/wiki/wiki-entry-88> 如果是其他语言，以此类推，总结就是路由设计上，主域名不变，后面文件路径不变，但是通过不同语言路由前缀，路由到不同语言；对于多语言内容上，我需要你给数据文件的数据结构，增加一个语言字段，给wiki条目标记语言类型，后续，我可能会把不同语言的条目内容，放到mongoDB中同一个DB下，不同collection，来区分不同语言；后端api数据查询也需要增加语言字段；目前测试数据文件db.json需要给每条数据增加一个新的字段，我建议你阅读这个文件的结构，创建一个增加新字段的脚本，用这个脚本来进行新字段的添加，需要确保每条测试数据都添加了正确的字段内容，字段内容在脚本中，让我自己编辑，比如目前需要的多语言字段，我需要给数据增加某种语言的字段，之后可能还需要整体添加别的字段，保留这个脚本到tests目录，因为只是本地临时开发用用。3.开发完，我需要你根据db.json的数据结构，增加一个新的脚本，用来给db.json增加新的数据，不影响已有数据，这个脚本目的是新增测试数据，需要每种语言都添加新的数据，内容在脚本中可以编辑，这样我可以隔离db.json文件，确保只增加数据，而不用影响已有数据。4.需要支持的多语言是：英文、法语、中文、日语、汉语、西班牙语、意大利语、俄语。5.我上面的需求需要进一步完善开发细节，再进行开发⸻⸻⸻⸻
更新需求11-28（草稿）：

1. GitHub repo和提pr，现在流程有一些变更。
原文是这样的：“GitHub repo
后续会创建一个新的公开repo，从后端接收所有pr请求，pr有创建新wiki数据的，有编辑wiki数据的，这些请求，我希望后端提pr的时候都携带固定tag，方便repo管理来进行识别，我建议在当前项目创建一个repo目录，把GitHub需要的操作和逻辑代码都写在里面，方便后续我在repo上进行操作，除了repo的基本配置，还要有action的代码，需要打通CF worker后端和repo的交互通信，注意公开repo，所以关键信息必须隐藏，不能暴露到公网。
提PR的数据格式
创建新的wiki，需要把前端传递给后端的json数据，完整添加到pr中，方便后续action再传递给后端。
编辑wiki数据，前端变更的数据信息，和前端获取的完整数据信息，发送给后端后，后端需要创建2次pr，第一次是原始完整信息（做好标记repo默认自动通过）把这个commit 的文件地址发给后端，后端开始第二次是变更数据信息，专门对比修改第一次的完整信息这样2个pr就可以实现repo的文件对比，主要是为了可视化方便，第二次是真正的数据变更，管理通过pr，然后触发action，把变更数据通过json发送给后端，后端再插入到mongoDB中。”
我现在的最新变化：
1. 由于当前项目使用nuxt混合渲染架构，部署到CF的page上，导致提pr没有API后端，来把用户的请求进行处理，我希望当用户提交修改wiki条目或者创建新的wiki条目的时候，先请求当前CF的page function，进行用户账号鉴权，然后API再把pr内容提交给GitHub repo的action，action监听消息，从后端获取消息后，生成pr。
2. mongoDB目前暂时没有配置，取代的是CF的KV的json数据，为了保证测试顺利，我希望你增加修改这个KV数据的逻辑，因为重点是打通GitHub repo action和CF page function的交互通信，当我创建新的wiki条目时，我希望直接能增加KV中的json数据，而如果我编辑wiki的时候，同样我希望能直接编辑KV中的json数据，这需要你记录json文件的对象位置。
3.关于如果是编辑wiki条目的问题，需求上要求提交2次pr，CF page function API 请求repo action发送用户数据的时候，可以考虑同时发送原始wiki条目数据和更新后的wiki条目数据给action，由action创建2次pr，原始数据默认通过，但是变更的数据需要repo管理人员审核通过才能合并，审核通过后，action自动把这个变更后的数据
⸻⸻⸻⸻
更新需求11-28（正式）：
GitHub repo和提pr，现在流程有一些变更。
原文是这样的：“GitHub repo
后续会创建一个新的公开repo，从后端接收所有pr请求，pr有创建新wiki数据的，有编辑wiki数据的，这些请求，我希望后端提pr的时候都携带固定tag，方便repo管理来进行识别，我建议在当前项目创建一个repo目录，把GitHub需要的操作和逻辑代码都写在里面，方便后续我在repo上进行操作，除了repo的基本配置，还要有action的代码，需要打通CF worker后端和repo的交互通信，注意公开repo，所以关键信息必须隐藏，不能暴露到公网。
提PR的数据格式
创建新的wiki，需要把前端传递给后端的json数据，完整添加到pr中，方便后续action再传递给后端。
编辑wiki数据，前端变更的数据信息，和前端获取的完整数据信息，发送给后端后，后端需要创建2次pr，第一次是原始完整信息（做好标记repo默认自动通过）把这个commit 的文件地址发给后端，后端开始第二次是变更数据信息，专门对比修改第一次的完整信息这样2个pr就可以实现repo的文件对比，主要是为了可视化方便，第二次是真正的数据变更，管理通过pr，然后触发action，把变更数据通过json发送给后端，后端再插入到mongoDB中。”

我现在的最新变化：
1.之前的过于复杂，我认为现在核心问题是跑通核心流程，我需要缩小范围，我们现在仅开发创建新的wiki条目的功能，缩小功能范围，先不开发编辑条目的功能。
2.创建新条目核心流程：前端请求相关API，CF page function进行鉴权，然后把前端发送的新wiki条目的数据，发送给GitHub repo的action，action监听数据后，检查到字段是新数据，根据用户的权限，如果是user生成一个新的pr，如果是admin则直接让action修改数据。
3.新的pr，用户权限是user，则这个pr需要repo管理的审核通过才能合并，合并后action根据内容，把新的数据插入到对应的数据库中。由于现在数据库还没搭建好，我们测试数据用的CF的KV中的一个json数据，那么我建议目前阶段，先把数据增加到CF的KV中的json数据中。
4.相关信息，CF的KV中的json数据和目录下db.json文件内容一致，你可以参考数据结构，来合理配置action向KV插入更新新的数据。
5.我已经创建好了repo，git remote add origin git@github-yyh0808:yyh0808/monkeyknows.git
git branch -M main
git push -u origin main
6.我当前关于GitHub的功能开发到repo目录下了，初始化repo，并上传代码到repo的时候，一定一定注意安全，不要把项目repo目录外的内容上传上去，因为我创建的是公开repo，需要注意安全。
7.repo/README.md这个文件，我需要你改为全英文，而不是现在的中文，如果开发action功能需要更新上传的时候，这个文件应该就是repo内的文件
------------------

更新需求12-5：
Worker架构重构

1. 创建新的/worker目录，用于独立的Cloudflare Worker部署（dev-wiki-worker）
   - worker/wrangler.toml: Worker配置文件，包含KV绑定
   - worker/src/index.ts: Worker入口文件，包含路由和CORS处理
   - worker/src/handlers/entries.ts: 条目API处理器
   - worker/src/handlers/categories.ts: 分类API处理器
   - worker/src/middleware/cors.ts: CORS中间件
   - worker/src/utils/kv.ts: KV数据库适配器
   - worker/README.md: Cloudflare Tunnel配置文档

2. Worker API端点设计：
   - GET /api/entries - 获取条目列表
   - GET /api/entries/:slug - 获取单个条目
   - GET /api/entries/search - 搜索条目
   - POST /api/entries - 创建新条目（明确的创建API）
   - PUT /api/entries/:slug - 编辑条目（明确的编辑API）
   - GET /api/categories - 获取分类列表

3. 前端集成：
   - composables/useWorkerApi.ts: Worker API调用composable
   - nuxt.config.ts: 添加workerApiUrl配置
   - NUXT_PUBLIC_WORKER_API_URL: 环境变量配置Worker地址

4. 登录注册功能保留在Page Functions中
5. CORS跨域处理已在Worker中实现

------------------

更新需求12-5：
1.当前项目使用page function，我需要一定改造，首先创建一个新的目录/worker，在worker目录下需要重新创建一个wrangler.toml，我希望这个子目录专门给worker部署使用，我已经在CF后台手动创建了这个worker（dev-wiki-worker），因为需要这个worker处理当前项目的一些API服务和Cloudflare Tunnel的建立来连接数据库。我需要你把当前关于请求数据库查询数据的API请求或者KV的请求都放进去用worker来处理API，并且关联好前端nuxt项目对API请求的组件，注意这不是page function，而是worker，登录注册的function功能需要保留，只是数据库关联API移动到worker管理，并且前端需要添加worker的通用地址，让我进行配置我可能会给worker添加二级域名，需要注意增加跨域问题处理，需要增加这个worker地址。
2.worker中创建Cloudflare Tunnel的通信，并在目录中写一个README.md文件，注明如何添加Cloudflare Tunnel的配置。
3.后端Worker API，需要明确的区分创建新wiki条目API和编辑修改wiki条目API，提供前端进行请求，携带明确的参数信息，方便后续功能开发
------------------
未完成撰写计划目标
在/repo目录下，是GitHub PR审核项目，我希望实现编辑文章的PR，后端生成“人工 Markdown diff”，PR 内容中以代码块+标记形式呈现。
GitHub 对 `diff` 代码块有内建支持，你的审阅者会看到非常清晰的红/绿差异。

### 优点

- **无需把数据库内容同步进入 Git 仓库**
- **完全控制 diff 的格式**
- **非常容易生成，语言无关**
- **不破坏你的 PR 文件内容**

### 缺点

- 不是 GitHub 原生文件；无法点击 inline comment（但 review 已够用）
------------------

更新需求12-9：
1.我希望给当前项目增加邮件发送和接收功能,需要使用 CF 最新的Email Routing 和 Email Sending功能,我的后端服务在/worker 目录下,和主目录的静态 nuxt 项目是隔离的,需要你了解/worker 目录下我的 CF 后端 worker 怎么运行的,来在这个目录创建对应发送邮件的 API 接口,并关联到前端 nuxt 项目中调用这个接口,实现发送邮件的功能.
2.CF 官方给出的发送邮件的方法例子,可以参考.是:export default {
  async fetch(request, env, ctx) {

    await env.SEND_EMAIL.send({
      to: [{ email: "hello@example.com" }],
      from: { email: "api-sender@your-domain.com", name: "Your App" },
      subject: "Hello World",
      text: "Hello World!"
    });

    return new Response(`Successfully sent email!`);
  },
};
3.发送邮件功能使用范围:注册时候使用,同时开发完后需要把邮件验证码改为必填项目,在用户输入邮件验证码后再提交表单进行注册,发送邮件前需要先进过 CF 的人机验证打勾,这点需要在用户注册时如果没有打勾就点击发送邮件,需要 toast提醒用户,打勾后才能点击发送邮件按钮;登录时候需要增加忘记密码的按钮,在前端增加忘记密码的验证页面,在忘记密码的验证页面中,用户输入邮箱后,需要先进行 CF 人机验证打勾,然后才能点击发送邮件按钮,等待用户输入邮箱验证码后,验证通过即可允许用户提交新密码,需要调用发送邮件的 API 接口,并关联到前端 nuxt 项目中调用这个接口,实现发送邮件的功能;所有功能涉及邮件验证码的,需要KV 存储,方便前端请求后端接口验证验证码的正确性,后端 API 生成并发送邮件验证码前,需要把验证码存储到 KV,这些都需要正确存储 ID 信息,方便后续验证.
4.接收邮件功能:前端入口 footer 底部有一个邮件图标,点击后进入联系我们页面,目前这个页面没有,需要新增,这个页面设置表单,填写用户希望咨询的信息,有 CF 人机验证,然后用户填写完成信息,前端请求后端接收邮件 API 功能;后端 API 需要在/worker 目录下创建Cloudflare Email Routing 功能,并在 worker 的后台让我手动配置转发邮件到我的其他私人邮箱的地址的环境变量信息.
5.发送邮箱我希望使用 monkeyknows@monkeyknows.wiki ;接收邮件我希望使用 contact@monkeyknows.wiki ; 转发的私人邮箱让我自己配置就好了.
6.注意默认项目是 nuxt 前端项目,并且使用 CFpage functions做简单 API 调用,而后端 worker 在/worker 目录下,负责复杂接口,目前是这样混合类型的方式.需要注意前端的 pinia 状态管理.注意新页面 UI 风格保持一致.
------------------

更新需求12-11：
1.前端 nuxt 增加一个全新的页面类型,叫做教程页面,类似于各种代码教程网站的结构或者类似 vitepress 博客的页面结构,教程页面不同于 wiki 条目页面,页面列表入口叫做教程,进入后是多个不同主题的列表,每个主题点击进入后是每个主题对应多个子详情页的合集,目录树大致是如此.
2.每个主题点击进入后的页面,左侧是目录树,右侧是每个目录的详情页文章内容,可以点击左侧目录的不同页面,右侧对应显示切换的不同文档的内容.在地址路径结构上,/主题/页码数字-文章标题#文章H1标题,这样的结构来展示,页码对应是左侧目录的排序,主题根页面需要是一个独立的文件来排列文章顺序,我希望路由能自动判断排序来修改路径中页码的数字.在路径上我的文章可能有 H1 标题,我希望在路径中显示 H1 标题内容进行快速导航定位文章内容,这样我发送给别人网址,如果携带文章 H1 标题参数,打开页面后自动滑动页面定位到该 H1 标题的位置.
3.教程主题详情页独立于 wiki 条目,是独立的详情页,数据也同样存储在 mongoDB 中,一个新的 collcation中,当前开发环境我建议参考db.json文件,新建一个新的 json 文件,存储每个不同主题的文章数据.
4.需要考虑 i18n 国际化,预留不同语言的参数.并且在前端组件需要支持 i18n,同时UI 需要支持 i18n 组件翻译语言.需要增加不同语言 UI.
5.考虑组件共享,需要你检查当前项目公共组件,考虑 pinia 状态管理,暂时不支持前端添加新的主题或者新的教程页面,也不支持编辑,内容的构建,全部由管理员手动插入到数据库中,前端仅读取内容,不允许登录或者未登录用户添加和修改内容.
6.入口问题,导航栏All Categories前增加这个教程页面的入口.footer的Quick Links下同样需要增加这个入口.
7.教程页面主题列表样式,参考首页卡片样式,保持差不多同样的样式,主题列表一次全部从数据库中拿到并展示,不限制数量,但是每个主题需要增加对应的 tag,通过 tag 来进行分类展示主题.主题列表页面需要分类展示所有主题.
8.UI方面,教程页面也就是主题列表页面的最上面,需要增加一个 Hexobanner,高度不要太高,写一些介绍的信息,介绍,这个列表是各类教程主题,专门用来学习的,是猴子都能读懂的教程.
9.完善搜索,搜索中需要能搜索出教程页面的子页面内容或者主题页内容.我建议搜索列表需要完善,在每个搜索项中增加 tag 标签来区分是 wiki 条目还是教程子页面内容,并且,搜索结果页面下面增加筛选按钮,默认是 all,可以选择 wiki 或者教程页面.每个搜索结果项,需要能正确的连接进入详情页,需要检查连接可用性.
------------------

更新需求12-11(plan2)：
1.我现在希望在当前项目构建 homelab 的 webserver 这个服务器已经通过 CF 打通了 CF worker,并且这个webserver 连接了所有mongodb,我需要帮我用 python 的FASTAPI 构建这个 webserver 项目.webserver 已经通过Pyenv安装好了最新的python.这个 API 服务,需要运行在本地 8080 端口
2.创建一个新的目录 webserver,这个项目的所有内容就是我打算部署到生产环境 webserver的内容.这个服务专门用来处理CF worker请求 mongoDB 的API 请求. 使用 restfulAPI 来通信.
3.这个API项目需要添加 几个 API:一个是数据查询专用 api,仅开放查询权限;一个是数据新建的 api,用来进行插入数据;还有就是数据的编辑,修改数据内容;最后有一个删除数据的API,需要严格的权限控制;
4.检查项目内关于mongoDB 的初始化的内容或者代码,参考数据结构,在这个新目录中创建一个新的 MD 文件告诉我从创建 DB 到初始化每个 colloction 的字段等等,我还没初始化这个已经搭建好的 mongoDB.目前是空的数据库,1 主 2 从集群.数据库在其他服务器,需要内网通信.数据库需要创建新的用户操作员,我认为至少需要 2 个,一个专门给读取数据用的,一个给所有新建和编辑数据用的,这些都需要备注好信息.
5.webserver需要所有 API 需要考虑鉴权问题,我建议设置密钥,从 CF worker和这个 API 项目内配置双向密钥,哪边请求发送密钥,另一边验证通过即可正常访问,因为都是后端通信,只需要简单确保安全即可,webserver 的密钥需要在环境变量中配置.
6.在新的目录 webserver目录下初始化 git,我需要给这个目录单独添加一个内网的远程 git 服务器,并把目录下的内容提交上去,然后更新代码,帮我把基础流程写在新目录下的 README 文件中.
7.阅读 worker 目录,这是 CF worker 的代码,我需要让 worker 的 API 请求,通过 CF tunnel 地址请求 webserver 的 API,来让前端项目能正常访问数据库的数据内容,需要重点注意数据字段的一致性,请求一致性.