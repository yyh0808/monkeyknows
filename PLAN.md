Wiki 百科网站架构（MongoDB + Nuxt + Vue + Cloudflare worker /page）

技术栈：前端：Vue (建议 Nuxt3 做 SSR/SEO)；后端：Node.js（Fastify / NestJS / Express）；数据库：MongoDB；可选全文搜索：Meilisearch / Elastic / Typesense；部署：Cloudflare worker/page前置代理和做web服务器，tunnel做内网连接，HomelabVM做MongoDB数据库

⸻

1. 概览

网站名称：猴子都能懂的开发者百科
网站地址：monkeyknows.wiki
目标：构建一个用于存储、检索、编辑和展示条目的技术类百科类网站（适用于GitHub所有开源项目，或者其他开源项目，开发者包、软件包、前端项目包、后端项目包、开源项目、使用语言、作者条目等）。重点是结构化元数据 + 可编辑条目 + 稳定的内链与版本管理。

核心要素：
	•	条目（Entry）为主单位，可包含 infobox（结构化字段）、若干内容区段（Markdown/RichText）和关系（关联其它条目）
	•	版本控制与审计（history）
	•	内链、自动生成目录（TOC）与解析 [[Internal Link]] 语法
	•	强大的搜索（关键词、标签、筛选）
	•	权限系统（游客/注册用户/编辑/管理员）
	•	DMCA/版权合规与下架流程

⸻

2. 技术选型建议（理由）
	•	MongoDB：模式灵活，适合半结构化的条目（infobox + 多变 sections），并且易于存储版本历史（document clone）
	•	Node.js：生态成熟，方便与 Vue 配合。推荐 Fastify（高性能）或 NestJS（结构化、模块化）
	•	Vue / Nuxt3：SEO/SSR 支持，适合内容类站点；前端组件化实现 infobox、TOC、内链渲染
	•	全文搜索引擎（Meilisearch/Typesense）：比 Mongo 的 text search 更快、更好做排名与联想
	•	CDN（Cloudflare/Akamai）：加速静态资源与封面图像
	•	Object Storage（S3/R2）：存放用户上传的封面/媒体（如果允许）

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
	•	users：basic profile, email, hashed password
	•	roles：enum: guest / user / editor / admin
	•	permissions：基于角色或基于资源的 ACL

4.4 tags / categories / publishers
	•	tags 集合用于快速聚合

⸻

1. API 设计（RESTful / GraphQL）

公共接口（示例）
	•	GET /api/entries/:slug — 获取条目（可指定 fields, ?v=version）
	•	GET /api/entries?id=...&q=... — 搜索/过滤
	•	POST /api/entries — 新建条目（需 auth + 权限）
	•	PATCH /api/entries/:id — 更新（创建新版本）
	•	GET /api/entries/:id/versions — 版本列表
	•	POST /api/entries/:id/revert — 回滚
	•	POST /api/upload — 上传封面（如果允许）
	•	POST /api/report — 举报 / DMCA 下架申请

管理接口
	•	GET /api/moderation/reports
	•	POST /api/moderation/action — 下架/隐藏/恢复

搜索服务
	•	GET /api/search?q=...&type=manga&tags=... => Proxy 到 Meilisearch 的查询

⸻

6. 编辑器与内容处理

编辑器选择
	•	推荐使用 TipTap（基于 ProseMirror）或 Markdown 编辑器（SimpleMDE / Toast UI）
	•	支持：内链（[[…]]）插入、表格、图片、引用

存储策略
	•	编辑提交 -> 后端生成渲染的 HTML（服务器端渲染或者在前端渲染）
	•	存 Markdown 原文在 sections[].content，以便版本 diff 与回滚

内链解析
	•	在保存或渲染阶段，解析 [[条目名]] 转为 /wiki/:slug 链接
	•	对未命中的内链可以显示为“未创建条目”并提供一键创建

TOC 自动生成
	•	基于 Markdown 标题生成目录（前端渲染）

⸻

7. 版本管理与审计
	•	每次保存创建一个新版本（increment version）
	•	versions 存储 diff 或完整 snapshot（tradeoff：storage vs compute）
	•	需支持：比较版本(diff)、回滚、查看某版本历史
	•	审计日志（谁在什么时候做了什么）存到单独 audit_logs 集合

⸻

8. 搜索架构

推荐使用 Meilisearch 或 Typesense：
	•	同步策略：后端写入 Mongo 后，异步通过 Worker 推送到 Search 引擎（确保最终一致）
	•	支持：模糊搜索、前缀匹配、权重（title > tags > content）、过滤（type、tags）
	•	搜索建议（Autocomplete/Instant）需要专门索引字段

⸻

9. 权限与审核流程
	•	角色分级：guest → user → editor → admin
	•	user：可提出编辑（需要审批或直接生效，取决策略）
	•	editor：可直接编辑与合并
	•	admin：管理权限
	•	推荐流程：普通用户提交的编辑进入 Review 队列，编辑/管理员审查后合并

⸻

10. 安全与合规
	•	输入过滤 / XSS 防御（markdown -> sanitize）
	•	上传文件白名单（只允许封面图片），启用病毒扫描（可选）
	•	CSRF、Rate limit、IP 阻断
	•	DMCA/版权下架流程：提供 POST /api/report 接口，管理员处理并可记录 takedown
	•	日志和监控（Elasticsearch + Kibana 或 Datadog / Grafana）

⸻

11. 性能、缓存和 CDN
	•	页面 SSR 后通过 CDN 缓存 (Cache-Control, ETag)
	•	对热门条目生成静态页面或 ISR（增量静态再生）
	•	API 缓存（Redis）用于高频读取：entry meta、热门列表
	•	Meilisearch 保持内存与索引优化

⸻

12. 异步任务与队列

使用 BullMQ/Redis 或 RabbitMQ：
	•	将写入后的搜索索引更新加入队列
	•	处理封面缩略图生成、第三方同步、通知推送

⸻

13. 部署与运维
	•	不容器化：部署网站本体到cloudflare page 或者worker。
	•	数据库使用mongoDB，在Homelab VM
	•	数据备份：MongoDB 定期备份 + 增量备份（hot snapshot）
	•	灾备：跨区备份
	•	CI/CD：GitHub Actions / GitLab CI => 流水线部署

⸻

1.  可扩展性 / 多语言
	•	多语言支持：entry 中增加 locales 字段或为每个语言建立独立文档
	•	i18n：前端使用 vue-i18n
	•	若站点用户多，考虑 shard Mongo 或读写分离

⸻

15. 运营相关（非技术但重要）
	•	提供清晰的版权声明与投诉渠道
	•	用户激励：贡献积分、待审核的贡献计数、贡献者页
	•	数据导入工具：支持 CSV / JSON 批量导入（需权限）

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
	•	鉴权（Auth0 / JWT）
	•	API 路由拆分
	•	Rate Limit
	•	反爬虫
	•	HTML 重写、SEO 注入
	•	GraphQL 或 BFF 层

Worker 就像一个智能反向代理。

3. 隧道可以连多个 VM / 多个服务

你可以创建多个 tunnel route：

api.xxx.com → homelab vm1:3000
img.xxx.com → homelab vm2:8080
wiki.xxx.com → homelab vm3:4000

4. 性能不差，而且 CDN 缓存可以抵消延迟

如果你 Worker 前面开了 Cache (Cache Everything)，静态请求甚至不会访问 Homelab。

5. 安全性极高
	•	Homelab 不暴露
	•	Worker 可以验证 token 后才允许走 Tunnel
	•	CF Zero Trust 可以加 identity-based 访问

⸻

✅ 最佳实践配置

① Homelab VM 安装 Tunnel 客户端

cloudflared tunnel create mywiki
cloudflared tunnel route dns mywiki wiki.example.com

配置服务地址：

cloudflared tunnel run mywiki \
 --url http://localhost:3000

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
	•	Worker 做多路由，比如 /api /img /search
	•	Worker 做缓存策略
	•	Worker 做 HTMLRewriter 注入 meta / script

⸻

✅ 生产级架构建议（强烈推荐）

1. Worker 内部不要硬编码 tunnel 域名

用环境变量：

HOMELAB_URL = "https://xxx.cfargotunnel.com"

2. 所有 API 请求走 Worker（不要直连 Tunnel）

为什么？
	•	Worker 可以 rate limit、缓存、WAF、JWT 验证
	•	Tunnel 直接暴露给外界较危险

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

/api/* → vm1
/img/* → vm2
/wiki/* → vm3


⸻

🎯 结论：你的做法就是 Cloudflare 官方推荐方案

你的方案：

Homelab VM 部署网站 → CF Tunnel → CF Worker 代理 → 用户访问

是完全正确的架构，而且是：
	•	安全
	•	稳定
	•	可伸缩
	•	不暴露公网
	•	零入侵家用网络

可以放心大胆用。
