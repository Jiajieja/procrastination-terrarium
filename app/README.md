# 拖延生态缸 · 正式前端

**MVP v1.0 · Phase 7 发布包。** 生态缸、植物图鉴和拖延成本报告共用本地快照，支持刷新恢复、结束反馈恢复、示例任务和确认重置。

## 本地运行

在项目根目录运行。需要 Node.js 22.16+（22.x）或 24+，以及 npm。

```powershell
cd app
npm.cmd ci
npm.cmd run dev -- --port 5173 --strictPort
```

打开 `http://127.0.0.1:5173/#terrarium` 体验正式业务。macOS/Linux 使用 `npm` 和 `npx`。[静态原型](../prototype/index.html)用于视觉评审，其中的记录和返回只切换预设场景。

## 检查与构建

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd run test:e2e
```

Playwright 使用构建产物，由测试自行启动 `vite preview` 并绑定 4173 端口。可用 `npm.cmd run preview` 手动检查 `dist/`。Playwright 浏览器只需在未安装的机器上下载一次。

若当前 PowerShell 没有全局 Node，本机 Phase 5.1 验证时使用了放在临时目录的便携 Node 22.16.0。该临时目录仍存在时可先把它加入当前会话路径：

```powershell
$phase51Node = Join-Path $env:TEMP 'terrarium-phase51-node/node-v22.16.0-win-x64'
$env:Path = "$phase51Node;$env:Path"
```

[架构与组件契约](../docs/14_Technical_Architecture.md) · [UX-001](../docs/15_Issue_Tracker.md)

领域入口为 `src/domain/index.ts`。Vitest 运行领域事务、生命周期、预演和报告测试；Playwright 覆盖页面骨架、生态缸和终止交互的桌面与窄屏回归。[引擎契约](../docs/16_Domain_Engine.md) · [规则和验收追溯](../docs/17_Rule_Test_Traceability.md)

## Phase 5.6 快速复验

1. 在本机地址打开生态缸，创建真实任务，记录推进并改期。刷新后点开同一株植物，核对外观、任务记录、原始截止日和有效截止日。
2. 标记完成，停在盛开反馈直接刷新，再从反馈打开图鉴。刷新详情或报告，确认历史保留且图鉴只有一条。在「拖延成本报告」一级入口，从任务卡片点「查看报告 →」。
3. 另建两项当天截止任务并推进一天。停在枯萎批次刷新，确认按原顺序恢复。从反馈查看报告，返回生态缸后再次刷新，确认已归档批次没有重现。
4. 在干净浏览器环境展开「演示辅助」，载入示例并刷新。测试重置时先取消，确认记录仍在，再选择「清除并重置」。刷新后从 2026-12-01 空缸开始。

本应用需要支持 LocalStorage 和 Web Locks 的浏览器安全上下文，例如 localhost 或 HTTPS。记录限定当前浏览器及网站来源。删除网站数据后会失去记录。多个标签页不会自动合并数据，检测到另一标签页写入会要求重新加载。损坏或不兼容的快照保留，重置需确认。

## Phase 6 候选版复验

在 `app/` 中执行 `npm.cmd run build`，再执行 `npm.cmd run preview -- --host 127.0.0.1 --port 4186 --strictPort`，用生产预览打开 `http://127.0.0.1:4186/#terrarium`。

1. 在新的浏览器上下文打开「演示辅助」，载入 12 月 3 日截止的示例。创建「课程报告」，截止 12 月 2 日，记录实际推进。
2. 换到 12 月 2 日，比较推迟前后的植物及 1→0 天时间窗口，确认推迟后改期到 12 月 3 日。换到 12 月 3 日继续推进，观察恢复，完成并进入图鉴与报告。刷新后检查原记录，返回生态缸并换到 12 月 4 日，观察示例枯萎。
3. 另开一个干净上下文，从两项手动任务分别走完成与逾期，不加载示例。停在结束反馈刷新一次，处理归档后再刷新，确认反馈没有重复出现。
4. 在 390 或 320 px 的多株生态缸中用 Tab 选到靠后的植物，按 Enter 打开详情并进入「今天做一点」。填写框应获得焦点。第一次 Escape 回到触发按钮，第二次回到该植物。同时查看各品种根部接地观感，并在报告历史中用键盘激活「查看报告」。

## 静态部署准备

`npm.cmd run build` 生成 `app/dist/`。后续部署时直接提供该目录的静态文件及 HTTPS，保留 `assets/`，让站点入口服务 `index.html`。深链接使用 Hash，无需配置服务端动态路由。正式公开来源需重新验证资源和本地持久化，当前阶段只使用本机生产预览和静态子路径。见[最终测试报告](../docs/18_Final_Test_Report.md)。

## Phase 6.2 最短复验

在 `app/` 运行 `npm.cmd run build` 后，用 `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort` 开启独立生产预览。打开 `http://127.0.0.1:4173/#terrarium` 并核对页眉 rc.2。若 4173 已运行最新预览，直接打开即可。

在新的浏览器上下文选择「开始快速体验」→「种下体验任务」（例如截止 12 月 5 日）→「记录第一步」→模拟换日→打开预演并确认推迟→再换日并记录推进→完成→从盛开反馈打开图鉴和报告。试关引导及刷新，确认任务照常保留。另用键盘打开「记录第一步」的表单，按 Escape，核对焦点返回原按钮。过程可参考[快速体验说明](../docs/11_Demo_Walkthrough.md)，正式发布等待负责人验收。

## Phase 7 发布包

rc.2 已通过产品负责人最终人工验收 12/12。页眉发布标识为 MVP v1.0，业务与视觉以验收通过的 rc.2 为基线。发布包提交位于 [独立发布目录](../release/phase7-v1.0/)，公开范围仅限页面、构建后的资源和 `.nojekyll`。真实发布地址及验收状态以[部署记录](../docs/19_Deployment_Report.md)为准。

## 正式公开体验

[打开拖延生态缸 MVP v1.0](https://jiajieja.github.io/procrastination-terrarium/)。通过 GitHub Pages 从 [独立公开发布仓库](https://github.com/Jiajieja/procrastination-terrarium)的 `main` 根目录提供，仅包含审核后的四个静态文件。无需登录或安装。公开验证结果与最短人工复验步骤见[部署记录](../docs/19_Deployment_Report.md)。

