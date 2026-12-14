# 拖延生态缸 · 正式前端技术架构

Phase 5.3 · 2026-12-11

采用 React、TypeScript、Vite、CSS 和原创 SVG。React 管理页面、选择和临时表单，TypeScript 表达冻结的业务事实，Vite 构建可静态托管的相对路径产物。三页使用 hash 导航，可刷新、前进后退及直接定位，不需要服务器重写路由。正式事实在一级导航上方共享，抽屉、表单和预演留在页面状态。Vitest 与 Playwright 分别检查纯函数和构建产物。

## 目录与依赖边界

```text
app/
  src/
    assets/                 # 原创宽屏、窄屏生态缸 SVG
    components/
      common/               # Layout、Button、Field、Status、Drawer、Modal
      plants/               # PlantRenderer、PlantStatePreview
      terrarium/            # Terrarium、PlantSlot、PlantSelection、预演面板
    pages/                  # 生态缸、植物图鉴、拖延成本报告
    domain/                 # 原始事实、业务事务、校验和派生视图
    state/                  # Hash 导航、会话快照、图鉴开发展示数据
    storage/SnapshotStore.ts # 快照读写接口
    styles/                # 设计令牌和响应式样式
    App.tsx, main.tsx
  tests/                   # Vitest、Playwright
  package.json, package-lock.json, tsconfig.json
  vite.config.ts, playwright.config.ts, README.md
```

页面组合组件及示例视图；示例数据不会进入领域和存储。领域模块读取单一 FactSnapshot，生成植物、图鉴和报告的投影。UI 的选中 ID、弹窗及当前／预计对比保持在展示层。存储只接受原始事实快照；日历日有效性、引用完整性及版本一致性须在正式规则或存储边界校验。此阶段的 SnapshotStore 只有接口，LocalStorage 实现尚未接入。

[冻结数据模型](04_Data_Model.md)中的 Task、Plant、DailyRecord、DeadlineChange、SimulationClock、TaskResult 已有对应类型。DailyRecord 用可区分联合表达推进时必填说明，暂停及推迟为空。Plant 保存品种和位置；PlantAppearance 表达派生阶段、受损和终止结果。TypeScript 日期模板提供形状约束，真实日期校验由领域引擎处理。

## 生态缸组件契约

| 组件 | 传入信息 | 职责 |
|---|---|---|
| Terrarium | plants、selectedId、onSelect | 选择宽窄背景，将植物按稳定槽位放入共享场景 |
| PlantSlot | plant 具有 id、title、slot、species、stage、damage、outcome；另接收 selected、onSelect | 独立可聚焦点选、可读标签、根部局部土缘；点击回传 ID |
| PlantRenderer | species、stage、damage、可选 outcome、grounded 和 frame | 复用植物结构和叶形，按输入渲染；统一根点 (80,155)，在缸内裁切土面下的几何 |
| PlantSelection | 任务视图和面板操作回调 | 展示任务操作层级，委托上层打开表单或预演 |
| PlantStatePreview | 同一 species、stage、frame 与 currentDamage、expectedDamage | 比较形态。两张图的值由调用方提供，包括受损封顶情景 |

槽位几何以四个为一段。第五株起，在同一可滚动生态缸纵向续接种植床。透明背景与植物遮挡独立。静态原型、原始背景 SVG、色板和图鉴样式作为迁移依据。[UX-001 及对比截图](15_Issue_Tracker.md)

## 实际验收与开发顺序

运行了依赖安装、开发服务、TypeScript 类型检查、Vitest、Vite 构建和 Playwright。Vitest 2 项通过；Playwright 6 项通过（桌面和窄屏各三项）。另用 Chromium 检查 1440、390、320 px 下的三个页面，无页面/控制台错误和横向溢出。业务验收用例仍保持待执行。

下一阶段先实现可独立测试的日期、推进及生命周期规则，再接任务终止、报告和图鉴投影。由统一事务层接入 React 和本地存储，最终执行规则级验收与部署。当前阶段已具备启动规则引擎开发的结构条件。

## Phase 5.2 领域层交接

新增 [规则引擎](16_Domain_Engine.md) 和 [验收追溯](17_Rule_Test_Traceability.md)。页面保持 Phase 5.1 开发示例。Phase 5.3 可从仓库的 `app/src/domain/index.ts` 接入命令结果、生态缸投影和推迟预演。图鉴、报告及存储在各自阶段接入。

## Phase 5.3 会话和生态缸接线

SessionProvider 挂载在三页路由之上。会话存储由 useSyncExternalStore 订阅，只有 executeCommand 返回 applied 才替换快照；相同日期与版本的重复提交由引擎防重。页面通过 terrariumPlants、reportForTask、previewPostpone、pendingFeedback 读取派生视图。打开或取消预演始终只改页面状态。正式日期来自会话，刷新回到初始空缸。

扩展种植床按领域槽位分组，独立按钮使用任务标识。前四槽保留原画面，追加床以同一组 CSS 土面坐标驱动场景和锚点，故原槽不会重排。归档后复用规则由引擎持有，正式归档控件待 Phase 5.4。

换日生成终止结果后，生态缸只显示待处理结果并锁定后续任务操作。Phase 5.4 可接上完整结束、归档与改期。图鉴与报告暂用明确标注的示例，Phase 5.6 再接入持久化。[实测及规则追溯](17_Rule_Test_Traceability.md)

## Phase 5.4 · 模拟时间与任务终止

| 入口 | 领域动作与提交 | 画面来源 |
|---|---|---|
| 修改截止日期 | 表单用 `previewDeadlineChange` 预览与校验，同一函数服务 `change-deadline` 事务。日期差值与剩余日历日使用领域日期工具。 | 任务详情和推迟预演从提交后的共享快照重新读取有效截止日。 |
| 标记完成／推进到明天 | `complete`／`next-day` 通过共享会话提交。截止当天有效，越过有效截止日才终止未完成任务。 | `terrariumPlants` 和 `pendingFeedback` 供生态缸与共用结束面板渲染真实盛开或枯萎。批次沿用领域槽位顺序。 |
| 返回或从反馈离开 | `App` 在切 Hash 页面前调用 `archive-feedback`。浏览器返回等外部 Hash 变更也由反馈守卫处理。失败停留在反馈中，可重试。 | 归档后的生态缸由快照重新派生，其他植物保持原槽位，旧槽位可再分配。 |
| 交接图鉴／报告 | `#collection?task=<id>` 与 `#report?task=<id>` 传递任务标识。批次中的报告链接指向用户当前查看的任务。 | 任务专属预览从 `collectionEntries`、`reportForTask` 与原始终止事实读数据。图鉴入口可读取生长历程和原始／最终有效截止日期。 |

会话 Provider 位于一级页面之上。改期预览、表单、批次植物选择均为界面状态。通用图鉴／报告入口仍展示标注示例，结束反馈的任务链接进入真实交接预览。完整动态页面属于 Phase 5.5。浏览器刷新保留快照和批次反馈属于 Phase 5.6。

## Phase 5.5 · 图鉴及报告数据交接

生态缸、结束反馈、图鉴、历史和报告仍共用一级导航上方的会话 Provider。结束反馈先调用既有归档事务，再按任务 ID 跳转。无任务 ID 的图鉴和报告入口分别显示收录列表和全任务历史。带 ID 的 Hash 打开真实详情，保留原链接、浏览器前进和后退。逾期批次从一级导航离开到图鉴时直接进入列表。

图鉴使用 `collectionEntries`。报告使用 `reportForTask`，归档日期读取原始结果。两页复用 `PlantHistory` 与植物 SVG。逾期枯萎事件显示在截止观察期之外，指标仍由领域观察边界计算。移除了预览页和开发示例数据模块。已有历史的空缸只依据当前任务和可见植物区分文案。快照仍在内存中，刷新恢复和跨标签页协调待 Phase 5.6。

## Phase 5.6 · 本地快照契约

- 存储键为 `procrastination-terrarium:snapshot`，封装为 `{ version: 1, facts: FactSnapshot }`。其中包含任务、植物、每日记录、改期链、模拟时钟、结果与归档日期、示例任务标识。植物外观、图鉴、报告、批次反馈和 UI 临时状态均由事实或界面派生。Phase 5.5 无已发布持久化格式需要迁移。
- 启动仅读取并通过领域校验。无快照时从 2026-12-01、revision 0 开始，首次合法事务才写入。待处理结束反馈优先恢复，即使旧 URL 带图鉴或报告。刷新与关闭页面不会确认反馈。
- 在 Web Locks 同源写锁内执行领域事务，比较读取时的完整存储值，校验候选快照，单次 `setItem` 成功后才发布到共享状态。不同标签页收到存储变更后提示重新加载。本阶段支持本机地址与支持 Web Locks 的安全上下文，保留数据冲突拒绝机制，无自动合并。
- 损坏、格式不兼容或存储不可读时暂停编辑。损坏值原样保留，确认重置时才替换。事务写入失败保留已保存记录及原界面业务状态，支持重试。确认重置以递增 revision 写入同一键中的空事实，只有无记录的首次启动用 revision 0，不清理其他网站数据。
- 独立演示辅助区提供初始空缸示例和确认重置。示例通过领域创建事务进入系统。历史列表的「查看报告」是带可访问名称的真实任务链接，按 taskId 导航。

## Phase 6 · 发布候选构建

当前标识为 **MVP v1.0-rc.1**，显示于正式应用页眉，仅用于发布管理。Vite 使用相对资源路径和 Hash 路由，`app/dist/` 是可提供静态文件的生产产物。在本机生产预览跑通完整旅程，并在纯静态子路径验证资源、直达、前进后退和刷新。部署时使用 HTTPS 与可持续的站点来源，本地快照按来源隔离。真实公开访问仍待 Phase 7。

原生弹窗打开后聚焦已标记字段，关闭后回焦仍在文档中的触发元素。键盘与长标题、多株槽位、响应式测试见[最终报告](18_Final_Test_Report.md)。

