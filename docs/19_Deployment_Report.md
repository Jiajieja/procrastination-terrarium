# 拖延生态缸 · Phase 7 部署记录

**当前状态：MVP v1.0 已上线并通过公开技术验收，等待负责人最终在线复验。**

| 核对项 | Phase 6.2 证据 |
|---|---|
| 旧记录 | 上次发布前检查只引用 rc.1、66 项 Vitest、82 项 Playwright。该结果作为历史基线。 |
| 旧页面及 4173 | 审计开始时 4173 未监听。用已有 dist 启动 rc.1，验证普通空缸与模拟日期可用，页面尚无双入口和状态引导。保存 1440、390 px 原版实拍。无法确认先前负责人访问的进程或构建哈希。 |
| 人工复验 | 产品定位、模拟日期、独立体验、快速体验路径、整体交付质量五项需优化。UX-003 未检查，无其他反馈。 |
| 新构建 | 2026-12-12 12:18:57（Asia/Shanghai）生成 `app/dist`。入口实际加载 `index-DuBxHtfE.js` 和 `index-C_OXED0w.css`。 |
| 最新本地预览 | 停止审计所用旧预览，完整构建和自动化后，用 `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort` 启动。使用全新 Chromium 验证 rc.2、新首页、Demo 时间控制、第一步和资源请求。 |
| 自动化 | TypeScript 检查、生产构建通过，Vitest 66/66、Playwright 86/86，0 失败、0 跳过。 |
| 问题状态 | UX-001 Closed，UX-003 待人工专项确认，UX-004 和 UX-005 Pending Review。 |

[打开本机生产预览](http://127.0.0.1:4173/#terrarium) · [最短复验路径](11_Demo_Walkthrough.md) · [新旧截图](../assets/screenshots/phase6.2/) · [测试报告](18_Final_Test_Report.md)

上述为 Phase 6.2 的历史记录。以下为 Phase 7 当前状态。

## Phase 7 · 人工确认与公开范围

负责人实际验收 rc.2 **12/12**，确认 Phase 6 最终验收通过。BUG-001、BUG-002、UX-001 至 UX-005 全部 Closed。负责人已确认采用账号 **Jiajieja**，创建公开仓库 `Jiajieja/procrastination-terrarium`，仅公开审核后的静态构建和 Pages 配置。计划从 GitHub Pages 的 `main` 分支根目录发布，无需 Actions 自定义工作流。依据[官方 Pages 发布源说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

## 本地发布产物

使用 Node.js 22.16.0、npm 10.9.2、Git 2.53.0。完整工作区不是 Git 仓库，未对其初始化或提交。独立发布目录为 [release/phase7-v1.0](../release/phase7-v1.0/)，本地分支 `main`，提交 `ae2ddd6a38c3ac7d00bf7785542021bef5f703ce`。构建时间 **2026-12-12 12:35:52（UTC+08:00）**。页面标识 **MVP v1.0**。核心业务及视觉来自已验收 rc.2。

| 实际发布文件 | Bytes | SHA-256 |
|---|---:|---|
| `.nojekyll` | 0 | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `index.html` | 382 | `c0134d9f07d0aea30928abcd15f6336f28f4626a6f4621054e7160113ab75ce2` |
| `assets/index-Bf1bue1p.js` | 297158 | `1965c4eccdaaff7e1a80d13f4403e37b3274efa8c5f1c983dab3dab3eb72c30a` |
| `assets/index-C_OXED0w.css` | 22874 | `b77ce570daff9882b639141b2be68858bc46ff1a1fff1b7199e7b403f2e4d59a` |

资源使用 Vite `base: "./"`，SVG 由应用渲染或内联。检查实际文件清单、Git 对象字节和依赖扫描。未发现额外 public 复制文件、内部文档、测试、截图、原型、环境文件、源码映射、凭证、用户任务快照或指向本机的正式导航。首次发现 Git 的换行转换导致 HTML 对象与构建字节差异，仅在独立仓库禁用转换，重新提交并核对四个对象逐字节一致。

## 实际验证

| 命令 | 结果 |
|---|---|
| `npm.cmd ci` | 停止本项目旧 Vite／esbuild 后重试成功 |
| `npm.cmd run typecheck` | rc.2 与 v1.0 均通过 |
| `npm.cmd test` | 两轮均 66 通过，0 失败，0 跳过 |
| `npm.cmd run build` | 两轮均通过 |
| `npm.cmd run test:e2e` | 两轮均 86 通过，0 失败，0 跳过 |

安装全量开发依赖时 npm 提示 3 项漏洞（1 moderate、2 critical）；`npm audit --omit=dev` 返回 0。发布包是静态产物，不在公开端运行开发工具。

本机 Vite 生产预览验证版本标识。独立静态 HTTP 服务在 `/procrastination-terrarium/` 子路径直接提供提交中的文件。在全新 Chromium 上下文分别用 1440、1024、768、390、320 px 实际完成五步体验、预演、两次换日、盛开、待处理反馈刷新、图鉴、报告、浏览器前进后退及归档。无资源失败、页面脚本错误或横向溢出。这些是本地证据。

## 远程发布与公开验收

负责人完成官方浏览器授权，GitHub CLI 验证登录为 **Jiajieja**。已创建 [公开发布仓库](https://github.com/Jiajieja/procrastination-terrarium)，推送 `main`，远程 HEAD 等于 `ae2ddd6a38c3ac7d00bf7785542021bef5f703ce`。GitHub API 的提交树只有上表四个文件。GitHub Pages 使用分支发布（`legacy`），来源为 `main` 的 `/`，启用公开访问与强制 HTTPS。状态 `built`，该提交的构建更新时间为 **2026-12-12 12:45:28（UTC+08:00）**。依据[GitHub Pages API](https://docs.github.com/en/rest/pages/pages)。

**正式 Demo：[拖延生态缸 MVP v1.0](https://jiajieja.github.io/procrastination-terrarium/)**

| 公开验收 | 实际结果 |
|---|---|
| 资源和出处 | 全新 Chromium 上下文直达公开 HTTPS，首页返回 200、正确渲染 v1.0。独立下载 HTML、JS、CSS 后计算 SHA-256，与本地发布表一致。SVG 由经验证的 JS 渲染。检查中无外部资源请求、资源失败或页面脚本错误。 |
| 核心旅程 | Chromium 的 1440、1024、768、390、320 px 匿名上下文通过。打开引导，创建任务、发芽、换日、预演、确认受损、跨日恢复、盛开、图鉴、报告及回缸归档均由业务事实驱动。确认推迟不换日、关闭引导不改变任务快照。 |
| Hash 与页面导航 | 从空会话直达公开图鉴与报告 Hash。真实任务详情前进、后退及刷新正常。未发现指向本机的正式导航。 |
| LocalStorage 与异常 | 在 390 px 的公开 Chromium 测试中，创建、发芽、受损、换日、改期、归档均经刷新验证。未确认盛开、同批逾期反馈均恢复，报告及图鉴历史保留。验证写入异常时换日回滚、损坏快照保留、取消与确认重置、刷新后空记录、示例加载及保存。独立公开会话首次没有本机或前一会话数据。 |
| 跨浏览器与移动 | Chromium 五种视口通过，Firefox 162.0 和 Playwright WebKit 27.2 在 390 px 通过匿名核心旅程、图鉴报告及刷新。移动端为浏览器视口模拟，未使用真实 Android 或 iOS 手机。 |
| 截图 | [公开环境实拍](../assets/screenshots/phase7/)共 20 张，1440 和 390 px 各十张。其他阶段截图保留。 |
| 网络诊断 | 首次探测时 Pages 为 building，Windows curl 因证书吊销查询离线报错。构建完成后，通过 Chromium、Firefox 和 WebKit 以默认 HTTPS 校验访问及验证。 |

## 产品负责人最终在线复验

1. 在手机或桌面无痕窗口打开 [正式 Demo](https://jiajieja.github.io/procrastination-terrarium/)，确认页眉为 MVP v1.0。点「开始快速体验」并输入一项任务（例如从模拟 12 月 1 日开始，截止选 12 月 5 日）。
2. 记录实际推进，模拟换日，比较主动推迟前后的状态。确认后核对受损且日期不变；再次换日，记录实际推进并观察恢复。
3. 完成任务，在未确认反馈时刷新。打开图鉴和报告，核对同一任务的历史；归档回缸后再刷新，确认历史仍在。记录仅保存在当前浏览器和网站来源，清除网站数据即清除本地记录。
4. 2–3 分钟为设计目标，尚无真人计时。54 条用例和公开验收分层记录于[验收追溯](17_Rule_Test_Traceability.md)。

**Phase 7 在线部署技术验收完成，等待负责人最终在线验收。Phase 8 尚未进入。**

