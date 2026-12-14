# 拖延生态缸 · Phase 6 规则与验收追溯

原始 [54 条验收用例](05_Acceptance_Criteria.md) 保留。这里记录实际执行层级。后续用例按最后一道必需验证归类，例如同时涉及 UI 和刷新时归入 Phase 5.6。

## 54 条验收用例的执行分类

| 阶段／数量 | 原编号 | 当前状态 |
|---|---|---|
| 5.2 纯业务 · 30 | AC-006、AC-007、AC-008、AC-009、AC-010、AC-011、AC-012、AC-013、AC-014、AC-015、AC-016、AC-018、AC-019、AC-020、AC-021、AC-022、AC-023、AC-024、AC-025、AC-027、AC-031、AC-032、AC-033、AC-039、AC-041、AC-042、AC-043、AC-044、AC-045、AC-047 | 领域断言已通过 |
| 5.3 UI 已完成 · 4 | AC-001、AC-002、AC-003、AC-049 | Chromium 桌面及窄屏完整操作通过 |
| 5.4 UI 已完成 · 1 | AC-034 | 同批排序、逐株反馈、统一归档及剩余植物原位并在截止当天完成，桌面和窄屏均已验证 |
| 5.5 UI 已完成 · 5 | AC-017、AC-028、AC-029、AC-030、AC-054 | Chromium 实测正式图鉴、任务报告、完成标签和直接完成历程 |
| 5.6 持久化 · 12 | AC-004、AC-026、AC-035、AC-036、AC-037、AC-038、AC-040、AC-046、AC-048、AC-050、AC-052、AC-053 | 浏览器刷新、恢复、冲突保护和失败回滚通过，逐条证据见 Phase 5.6 |
| 6 浏览器交互 · 2 | AC-005、AC-051 | 五视口多株、位置复用、键盘回焦和独立点击通过；植物视觉自然度另待复验 |
| Phase 7 公开访问 | 基线文末全局要求 | 公开链接、免登录及完整流程待执行，无独立 AC 编号 |

UI 和持久化组中已执行的领域断言包括任务输入校验、随机区间、一致性约束、预演纯度、完成标签、批次重建、幂等和快照版本重放。它们来自纯内存快照、JSON 往返或命令测试。本轮保留 30 条纯业务断言的分类。正式图鉴和报告已接入真实派生数据，刷新恢复见 Phase 5.6。

## 规则到测试套件

| 规则编号 | 执行证据 |
|---|---|
| RULE-001、005、011、012 | 事务套件 AC-001/003/004/005/041/048。单缸槽位、唯一标识、边界随机分配与复用。 |
| RULE-002、003、004、006、013、014、015 | 行为套件 AC-006–016/020/043/049。确认、去重、同日覆盖、阶段上限和恢复。 |
| RULE-007、010、016、018、020、021、024 | 投影套件 AC-017/018/021/022/024/028–032/034–036/042/044–047/050/054。终止、收录、批次、归档与单日统计。 |
| RULE-008、017 | 事务及投影套件 AC-023–032/044/047。原始日、改期差值、边界与标签。 |
| RULE-009、019、023 | 事务及投影套件 AC-019/021/033–041/050/052/053。自然日、原子快照、重复提交、恢复输入校验。浏览器写入和跨标签页锁待 Phase 5.6。 |
| RULE-022 | 行为、事务及投影套件 AC-013/014/016/023/026/042–045/049。窗口、暂记和终止观察期。 |

测试文件：[事务](../app/tests/domain-transactions.unit.ts) · [行为](../app/tests/domain-behavior.unit.ts) · [投影](../app/tests/domain-projections.unit.ts)。标题含 RULE／AC 编号。规则自动化覆盖全部 24 条的领域部分，视觉表达、持久化和正式页面另行执行。

## 实跑结果

| 命令 | 执行结果 |
|---|---|
| `npm.cmd run typecheck` | 通过 |
| `npm.cmd test` | 共 53 项，53 通过，0 失败，0 跳过。含 51 项新增领域测试与 2 项原导航测试。 |
| `npm.cmd run build` | 通过 |
| `npm.cmd run test:e2e` | 共 6 项，6 通过，0 失败，0 跳过。 |

复核补强了 AC-034 的领域断言。输入任务数组倒序时，同一批次的终止记录与反馈均按槽位升序输出。新增断言先复现了顺序差异，修复后四条命令已全量重跑，结果如上。

## Phase 5.3 UI 实测

| 新完成或部分覆盖 | 浏览器证据 |
|---|---|
| AC-001、AC-003 | 初始空白，经真实创建即时获得种子并点选；多株独立，新增第 5、6 株不改变已有槽位。 |
| AC-002 | 空白名称、空与非法日期、过去日期给出错误且不种下任务；日期和名称保留供修正，双击不会重复创建。 |
| AC-049 | 模拟 8 日、10 日截止，实时显示 3 → 2 天及健康 → 轻度预览。可回推进入口或取消；只有确认提交，日期仍为 8 日。 |
| AC-034 | 同批枯萎并按位置核对，切页回来仍有待处理反馈，养护按钮锁定；批次归档和完整反馈待 Phase 5.4。 |
| AC-005、AC-051 | 浏览器检查多株滚动、点击和部分键盘回焦。完整容量、视觉与可用性仍在 Phase 6 验证。 |

[核心交互浏览器用例](../app/tests/e2e/terrarium.spec.ts) · [骨架回归](../app/tests/e2e/shell.spec.ts)。

| 实际命令 | 结果 |
|---|---|
| `npm.cmd run typecheck` | 通过 |
| `npm.cmd test` | 55 项，55 通过、0 失败、0 跳过。保留 53 项，新增会话及组件测试各 1 项。 |
| `npm.cmd run build` | 通过 |
| `npm.cmd run test:e2e` | 22 项，22 通过、0 失败、0 跳过。桌面与窄屏各 11 项，含适配真实会话的 6 条既有回归。 |

首轮 E2E 复现窄屏槽位定位层拦截点击。改为仅植物按钮承接指针后重跑；日期断言定位日期本身，校验推迟前后严格相同。另从正式浏览器流程在 1440、390、320 px 截图并检查六株按钮矩形未重叠，未观察到浏览器脚本错误。这些是自动化检查，无新增用户体验测试。

## Phase 5.3.1 · 两项 P0 回归

[测试 A–E](../app/tests/e2e/terrarium-regression.spec.ts)依次验证实际推进并返回、连续换日、跨日受损恢复及成长、一级导航保留、同日修正与重复推进。修复前正式应用中的 B、D 已通过，A、C、E 因缺少具名返回动作而失败。静态原型能复现固定禁用的换日控件和切回预设造成的外观复位。正式应用的逾期锁定继续按 RULE-019/020 执行，并验证禁用原因的可读性。

最终实跑 `npm.cmd run typecheck`、`npm.cmd test`、`npm.cmd run build`、`npm.cmd run test:e2e`。类型检查和构建通过，Vitest 55/55，Playwright 34/34（原 22 项及新增 12 项），最终失败、跳过均为 0。54 条原始验收分类沿用。BUG-001、BUG-002 保持 Pending Review，等待负责人复验。

## Phase 5.4 · 改期、终止与归档实测

[Playwright 路径 A–K](../app/tests/e2e/termination.spec.ts)以真实创建、改期、确认、换日、反馈和导航操作覆盖业务交接。

| 路径 | 规则与验收观察 |
|---|---|
| A–C | RULE-008/017，AC-023/025/026/027。改期保持原始日期、槽位、植物受损和行为。推迟预演读取新窗口。同日 10→13→11→10 派生 3 次、延期 3 天、提前 3 天、净变更 0 天。浏览器拒绝非法、过去和相同日期，取消保留原值。终止后改期入口不可用，拒绝事务由既有领域断言覆盖。AC-026 的刷新部分待 Phase 5.6。 |
| D–G | RULE-016/018/019/021/024，AC-017/018/021/024/027/028/030/054。覆盖恢复后完成、原计划内及延期后盛开、直接在提前改期后的截止当天完成、真实图鉴资格与报告推进类日。直接完成只有 1 个推进类日，首次独立推进仍为「未单独记录」。原用例中的完整图鉴、报告和历程交互仍待 Phase 5.5。 |
| H–K | RULE-010/011/020，AC-034/036/050。同批按槽位顺序逐株查看，报告导航一次归档整批，存活植物原位且截止当日可完成。覆盖槽位复用、返回回退不重现反馈、逾期无图鉴资格和未新增主动推迟日。持久化部分待 Phase 5.6，既有领域测试继续验证终止和归档的幂等性。 |
| L | 在 Chromium 1440、390、320 px 运行真实操作，确认改期、盛开、单株枯萎、批次及归档可操作。截图节点的页面宽度等于视口宽度，未捕获脚本错误。完整视觉与可用性验收仍待 Phase 6。见[截图目录](../assets/screenshots/phase5.4/)。 |

| 实际命令 | 最终结果 |
|---|---|
| `npm.cmd run typecheck` | 通过 |
| `npm.cmd test` | 55 项，55 通过，0 失败，0 跳过 |
| `npm.cmd run build` | 通过 |
| `npm.cmd run test:e2e` | 48 项，48 通过，0 失败，0 跳过。原 34 项及 7 条新增场景各运行于桌面和窄屏。 |

首轮端到端执行为 47 通过、1 失败、0 跳过。保留原双击创建断言，修复窄屏第二击命中背景详情动作后，完整执行四条命令并通过。原有批次导航断言已按 RULE-020 更新为离开时一次归档，并保留批次顺序和换日锁定检查。54 条原始用例编号保留。

## Phase 5.5 · 图鉴、报告及归档回归

| 原验收编号 | 浏览器实测 |
|---|---|
| AC-017、AC-054 | 直接完成盛开并收录，推进类日 1、恢复日 0，首次实际推进「未单独记录」，历程无虚构发芽。 |
| AC-028 | 原截止 5 日、改为 8 日、历史推迟后在 7 日完成。展示「延期后完成」、真实截止日期及推迟记录。 |
| AC-029 | 原定 10 日，提前至 5 日并在当天完成，显示「原计划内完成」及「提前改期后按时完成」。 |
| AC-030 | 原定 10 日，延期至 13 日，在 9 日完成，显示「原计划内完成」及「曾改期」。 |

[新增浏览器回归](../app/tests/e2e/journal.spec.ts)覆盖 A–N，包括同品种独立记录、错误 ID、原始五日观察样例、暂记与结算、改期顺序、归档后空缸及逾期报告稳定性。AC-026 的三次改期在同一会话中通过，刷新部分仍待执行。新增领域用例直接对照归档前后原始事实、终止结果及两类派生数据。

| 实际命令 | 最终结果 |
|---|---|
| `npm.cmd run typecheck` | 通过 |
| `npm.cmd test` | 56 通过，0 失败，0 跳过 |
| `npm.cmd run build` | 通过 |
| `npm.cmd run test:e2e` | 60 通过，0 失败，0 跳过，含 6 个新增场景的桌面及窄屏运行 |

首轮端到端为 56 通过、4 失败，因历史列表断言误计返回链接，以及旧预览的标题定位在正式图鉴命中卡片和详情两个标题。限定断言范围，继续检查真实记录数、详情及归档。另以 Chromium 1440、390、320 px 执行实际业务操作，确认截图节点无横向溢出、未捕获脚本错误。同品种复现固定随机抽样值，任务均从 UI 创建并完成。见[实际截图](../assets/screenshots/phase5.5/)。

## Phase 5.6 · 十二条本地生命周期验收

| 原编号 | 实际证据 |
|---|---|
| AC-004 | 合法抽取两个郁金香同名任务，刷新分别推进，报告保持各自说明。 |
| AC-026 | 5 日依次改期 10→13→11→10，刷新后验证顺序、三个前后日期和累计差值。 |
| AC-035 | 关闭页面后从同一来源重开，恢复同一个盛开反馈。归档失败可重试，刷新后图鉴只有一条。领域回归保留重复确认和完成断言。 |
| AC-036 | 刷新恢复同一有序枯萎批次，应用内打开报告时整批归档。报告只读且无图鉴入口。 |
| AC-037 | 有不同任务和改期链时刷新，复现植物槽位、模拟日期和暂记。再推进并核对只结算一次。 |
| AC-038 | 第二标签页固定为 2038 年真实时间，仍读取正确模拟日。另一标签页换日后显示重新加载提示。原版本重放通过会话测试拒绝。 |
| AC-040 | 双任务截止换日注入写入异常，原始存储与模拟日保持，重试后原子生成完整批次。 |
| AC-046 | 两个同品种、同名但不同 ID 的完成任务反复刷新，均只出现一次。各报告含自己的行为，已结算推迟可区分。 |
| AC-048 | 领域测试覆盖等宽区间，浏览器固定在 0、.25、.5、.75、.999999 创建，刷新后核对各植物。 |
| AC-050 | 待处理盛开反馈进入图鉴时注入归档写入失败，反馈与旧快照保留。重试并刷新后只收录一次。 |
| AC-052 | 初始空缸加载示例，确认已有数据时入口不可用。示例正常推进、刷新恢复。取消重置无写入，确认后初始日及空缸保持，无关键保留。 |
| AC-053 | 无快照、有效及错误快照分别验证，损坏数据未被覆盖。单元测试补充不可读、非法日期、缺字段、关联异常与重复标识。 |

[浏览器验收 A–R](../app/tests/e2e/persistence.spec.ts)与[存储单元测试](../app/tests/storage.unit.ts)联合覆盖。AC-005、AC-051 继续留待人工视觉和可用性验收，公开访问待 Phase 7。

| 实际命令 | 最终结果 |
|---|---|
| `npm.cmd run typecheck` | 通过 |
| `npm.cmd test` | 66 通过，0 失败，0 跳过 |
| `npm.cmd run build` | 通过 |
| `npm.cmd run test:e2e` | 78 通过，0 失败，0 跳过 |

接入异步写入后，测试改为等待可见的事务提交结果再读取日期、导航或刷新，保留原结果断言。同名场景限定选中元素以避免 Playwright 严格定位冲突。在 Chromium 1440、390、320 px 通过实际操作检查恢复路径与报告入口，截图节点无横向溢出或页面脚本异常。见[截图](../assets/screenshots/phase5.6/)。

## Phase 6 · 54 条逐条矩阵

浏览器和持久化状态与纯业务断言分列。人工栏中的组级反馈来自产品负责人对 Phase 5.5 和 5.6 的实际验收，不外推为逐条人工通过。「本轮」是候选版本的生产预览操作。54 条原始用例保持不变；根点自然度仍待负责人复验，公开访问属于 Phase 7。

| 原用例 | 冻结规则 | 单元／浏览器证据 | 执行状态及边界 | 人工反馈或实际观察 |
|---|---|---|---|---|
| AC-001 | RULE-001、RULE-011、RULE-019 | [会话](../app/tests/session.unit.ts#L4)、[事务](../app/tests/domain-transactions.unit.ts#L40)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L4) | 浏览器交互通过，原场景覆盖 | 5.5 创建／推进 |
| AC-002 | RULE-011、RULE-017 | [事务](../app/tests/domain-transactions.unit.ts#L28)、[事务](../app/tests/domain-transactions.unit.ts#L40)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L21) | 浏览器交互通过，原场景覆盖 | 无此条独立人工结论 |
| AC-003 | RULE-001、RULE-005、RULE-011 | [事务](../app/tests/domain-transactions.unit.ts#L80)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L4)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L162) | 浏览器交互通过，原场景覆盖 | 无此条独立人工结论 |
| AC-004 | RULE-005、RULE-012、RULE-023 | [事务](../app/tests/domain-transactions.unit.ts#L56)、[持久化](../app/tests/e2e/persistence.spec.ts#L207) | 持久化验证通过，原场景覆盖 | 5.6 基础恢复（组级） |
| AC-005 | RULE-001、RULE-011、RULE-020 | [事务](../app/tests/domain-transactions.unit.ts#L80)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L162)、[候选验证](../app/tests/e2e/release-candidate.spec.ts#L25) | 浏览器交互通过，原场景覆盖。以滚动、独立点选、原位和复用通过；UX-001 自然度另复验 | 本轮五视口操作 |
| AC-006 | RULE-003、RULE-013、RULE-014 | [行为](../app/tests/domain-behavior.unit.ts#L5)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L51) | 纯业务断言通过，浏览器部分覆盖 | 5.5 创建／推进 |
| AC-007 | RULE-003、RULE-013、RULE-014 | [行为](../app/tests/domain-behavior.unit.ts#L5)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L51) | 纯业务断言通过，浏览器部分覆盖 | 无此条独立人工结论 |
| AC-008 | RULE-002、RULE-009、RULE-015 | [行为](../app/tests/domain-behavior.unit.ts#L30) | 纯业务断言通过 | 无此条独立人工结论 |
| AC-009 | RULE-006、RULE-015、RULE-019 | [行为](../app/tests/domain-behavior.unit.ts#L43)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L118) | 纯业务断言通过，浏览器部分覆盖 | 无此条独立人工结论 |
| AC-010 | RULE-002、RULE-013、RULE-023 | [行为](../app/tests/domain-behavior.unit.ts#L15)、[行为](../app/tests/domain-behavior.unit.ts#L30)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L51) | 纯业务断言通过，浏览器部分覆盖 | 无此条独立人工结论 |
| AC-011 | RULE-004、RULE-013、RULE-015 | [行为](../app/tests/domain-behavior.unit.ts#L53)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L99) | 纯业务断言通过，浏览器部分覆盖 | 无此条独立人工结论 |
| AC-012 | RULE-004、RULE-013、RULE-014 | [行为](../app/tests/domain-behavior.unit.ts#L15)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L99) | 纯业务断言通过，浏览器部分覆盖 | 无此条独立人工结论 |
| AC-013 | RULE-004、RULE-013、RULE-014、RULE-022 | [行为](../app/tests/domain-behavior.unit.ts#L66) | 纯业务断言通过 | 无此条独立人工结论 |
| AC-014 | RULE-006、RULE-013、RULE-014、RULE-022 | [行为](../app/tests/domain-behavior.unit.ts#L72)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L118) | 纯业务断言通过，浏览器部分覆盖 | 无此条独立人工结论 |
| AC-015 | RULE-003、RULE-014、RULE-015 | [行为](../app/tests/domain-behavior.unit.ts#L84)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L118) | 纯业务断言通过，浏览器部分覆盖 | 无此条独立人工结论 |
| AC-016 | RULE-002、RULE-015、RULE-022 | [行为](../app/tests/domain-behavior.unit.ts#L93) | 纯业务断言通过 | 无此条独立人工结论 |
| AC-017 | RULE-007、RULE-016、RULE-021、RULE-024 | [投影](../app/tests/domain-projections.unit.ts#L21)、[终止](../app/tests/e2e/termination.spec.ts#L122)、[图鉴报告](../app/tests/e2e/journal.spec.ts#L21)、[图鉴报告](../app/tests/e2e/journal.spec.ts#L47) | 浏览器交互通过，原场景覆盖 | 5.5 完成／盛开 |
| AC-018 | RULE-004、RULE-013、RULE-016 | [投影](../app/tests/domain-projections.unit.ts#L39)、[终止](../app/tests/e2e/termination.spec.ts#L69) | 纯业务断言通过，浏览器部分覆盖 | 无此条独立人工结论 |
| AC-019 | RULE-013、RULE-019、RULE-023 | [事务](../app/tests/domain-transactions.unit.ts#L122) | 纯业务断言通过 | 无此条独立人工结论 |
| AC-020 | RULE-011、RULE-013 | [行为](../app/tests/domain-behavior.unit.ts#L15)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L51) | 纯业务断言通过，浏览器部分覆盖 | 无此条独立人工结论 |
| AC-021 | RULE-009、RULE-016、RULE-019 | [投影](../app/tests/domain-projections.unit.ts#L8)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L139)、[终止](../app/tests/e2e/termination.spec.ts#L122) | 纯业务断言通过，浏览器部分覆盖 | 无此条独立人工结论 |
| AC-022 | RULE-010、RULE-016、RULE-019 | [投影](../app/tests/domain-projections.unit.ts#L8) | 纯业务断言通过 | 无此条独立人工结论 |
| AC-023 | RULE-008、RULE-017、RULE-022 | [事务](../app/tests/domain-transactions.unit.ts#L93)、[终止](../app/tests/e2e/termination.spec.ts#L25) | 纯业务断言通过，浏览器部分覆盖 | 无此条独立人工结论 |
| AC-024 | RULE-008、RULE-017、RULE-019 | [投影](../app/tests/domain-projections.unit.ts#L54)、[终止](../app/tests/e2e/termination.spec.ts#L122) | 纯业务断言通过，浏览器部分覆盖 | 无此条独立人工结论 |
| AC-025 | RULE-008、RULE-017 | [事务](../app/tests/domain-transactions.unit.ts#L93)、[终止](../app/tests/e2e/termination.spec.ts#L42) | 纯业务断言通过，浏览器部分覆盖 | 无此条独立人工结论 |
| AC-026 | RULE-008、RULE-017、RULE-022 | [事务](../app/tests/domain-transactions.unit.ts#L93)、[持久化](../app/tests/e2e/persistence.spec.ts#L78)、[终止](../app/tests/e2e/termination.spec.ts#L42)、[图鉴报告](../app/tests/e2e/journal.spec.ts#L145) | 持久化验证通过，原场景覆盖 | 无此条独立人工结论 |
| AC-027 | RULE-008、RULE-017、RULE-018、RULE-019 | [事务](../app/tests/domain-transactions.unit.ts#L115)、[终止](../app/tests/e2e/termination.spec.ts#L103) | 纯业务断言通过，浏览器部分覆盖 | 无此条独立人工结论 |
| AC-028 | RULE-008、RULE-017、RULE-018、RULE-021 | [投影](../app/tests/domain-projections.unit.ts#L64)、[终止](../app/tests/e2e/termination.spec.ts#L103)、[图鉴报告](../app/tests/e2e/journal.spec.ts#L47) | 浏览器交互通过，原场景覆盖 | 5.5 延期收录 |
| AC-029 | RULE-007、RULE-017、RULE-018 | [投影](../app/tests/domain-projections.unit.ts#L54)、[图鉴报告](../app/tests/e2e/journal.spec.ts#L145) | 浏览器交互通过，原场景覆盖 | 无此条独立人工结论 |
| AC-030 | RULE-007、RULE-017、RULE-018 | [投影](../app/tests/domain-projections.unit.ts#L64)、[终止](../app/tests/e2e/termination.spec.ts#L69)、[图鉴报告](../app/tests/e2e/journal.spec.ts#L145) | 浏览器交互通过，原场景覆盖 | 无此条独立人工结论 |
| AC-031 | RULE-008、RULE-017、RULE-018、RULE-019 | [投影](../app/tests/domain-projections.unit.ts#L54) | 纯业务断言通过 | 无此条独立人工结论 |
| AC-032 | RULE-008、RULE-010、RULE-017 | [投影](../app/tests/domain-projections.unit.ts#L81) | 纯业务断言通过 | 无此条独立人工结论 |
| AC-033 | RULE-009、RULE-013、RULE-019 | [事务](../app/tests/domain-transactions.unit.ts#L122) | 纯业务断言通过 | 无此条独立人工结论 |
| AC-034 | RULE-010、RULE-016、RULE-019、RULE-020 | [投影](../app/tests/domain-projections.unit.ts#L81)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L139)、[终止](../app/tests/e2e/termination.spec.ts#L138)、[终止](../app/tests/e2e/termination.spec.ts#L173) | 浏览器交互通过，原场景覆盖 | 5.6 终止／历史（组级） |
| AC-035 | RULE-010、RULE-020、RULE-021 | [投影](../app/tests/domain-projections.unit.ts#L81)、[投影](../app/tests/domain-projections.unit.ts#L108)、[持久化](../app/tests/e2e/persistence.spec.ts#L92) | 持久化验证通过，原场景覆盖 | 5.6 终止／历史（组级） |
| AC-036 | RULE-010、RULE-020、RULE-023 | [投影](../app/tests/domain-projections.unit.ts#L81)、[持久化](../app/tests/e2e/persistence.spec.ts#L123)、[终止](../app/tests/e2e/termination.spec.ts#L138) | 持久化验证通过，原场景覆盖 | 5.6 终止／历史（组级） |
| AC-037 | RULE-005、RULE-009、RULE-011、RULE-013、RULE-017、RULE-023 | [投影](../app/tests/domain-projections.unit.ts#L162)、[持久化](../app/tests/e2e/persistence.spec.ts#L22) | 持久化验证通过，原场景覆盖 | 5.6 基础恢复（组级） |
| AC-038 | RULE-009、RULE-019、RULE-023 | [事务](../app/tests/domain-transactions.unit.ts#L122)、[持久化](../app/tests/e2e/persistence.spec.ts#L248) | 持久化验证通过，原场景覆盖。旧版本重放与真实日期独立；跨标签提示覆盖，不做自动合并 | 无此条独立人工结论 |
| AC-039 | RULE-019 | [事务](../app/tests/domain-transactions.unit.ts#L12)、[事务](../app/tests/domain-transactions.unit.ts#L18) | 纯业务断言通过。闰日整链通过领域计算；无浏览器闰日长跨度人工运行 | 无此条独立人工结论 |
| AC-040 | RULE-019、RULE-020、RULE-023 | [投影](../app/tests/domain-projections.unit.ts#L81)、[存储](../app/tests/storage.unit.ts#L42)、[持久化](../app/tests/e2e/persistence.spec.ts#L123) | 持久化验证通过，原场景覆盖 | 无此条独立人工结论 |
| AC-041 | RULE-001、RULE-023 | [会话](../app/tests/session.unit.ts#L4)、[事务](../app/tests/domain-transactions.unit.ts#L63) | 纯业务断言通过 | 无此条独立人工结论 |
| AC-042 | RULE-007、RULE-021、RULE-022、RULE-024 | [投影](../app/tests/domain-projections.unit.ts#L121)、[图鉴报告](../app/tests/e2e/journal.spec.ts#L119) | 纯业务断言通过，浏览器部分覆盖 | 5.5 推进／推迟／恢复 |
| AC-043 | RULE-009、RULE-013、RULE-019、RULE-022 | [行为](../app/tests/domain-behavior.unit.ts#L100)、[图鉴报告](../app/tests/e2e/journal.spec.ts#L119) | 纯业务断言通过，浏览器部分覆盖 | 无此条独立人工结论 |
| AC-044 | RULE-017、RULE-018、RULE-022 | [投影](../app/tests/domain-projections.unit.ts#L138) | 纯业务断言通过 | 无此条独立人工结论 |
| AC-045 | RULE-015、RULE-016、RULE-021、RULE-022 | [投影](../app/tests/domain-projections.unit.ts#L150)、[图鉴报告](../app/tests/e2e/journal.spec.ts#L70) | 纯业务断言通过，浏览器部分覆盖 | 5.5 逾期报告与图鉴排除 |
| AC-046 | RULE-005、RULE-007、RULE-021、RULE-023 | [投影](../app/tests/domain-projections.unit.ts#L108)、[持久化](../app/tests/e2e/persistence.spec.ts#L207) | 持久化验证通过，原场景覆盖 | 无此条独立人工结论 |
| AC-047 | RULE-007、RULE-017、RULE-018、RULE-021 | [投影](../app/tests/domain-projections.unit.ts#L64) | 纯业务断言通过 | 无此条独立人工结论 |
| AC-048 | RULE-005、RULE-012、RULE-023 | [事务](../app/tests/domain-transactions.unit.ts#L56)、[持久化](../app/tests/e2e/persistence.spec.ts#L260) | 持久化验证通过，原场景覆盖。四区间由领域断言覆盖；边界抽样刷新实测 | 无此条独立人工结论 |
| AC-049 | RULE-002、RULE-009、RULE-013、RULE-022 | [预演组件](../app/tests/consequence-panel.unit.ts#L8)、[行为](../app/tests/domain-behavior.unit.ts#L100)、[生态缸](../app/tests/e2e/terrarium.spec.ts#L69) | 浏览器交互通过，原场景覆盖 | 本轮生产预演 |
| AC-050 | RULE-010、RULE-020、RULE-021、RULE-023 | [投影](../app/tests/domain-projections.unit.ts#L81)、[持久化](../app/tests/e2e/persistence.spec.ts#L92)、[终止](../app/tests/e2e/termination.spec.ts#L173) | 持久化验证通过，原场景覆盖 | 5.5 反馈入口 |
| AC-051 | RULE-001、RULE-011、RULE-013 | [候选验证](../app/tests/e2e/release-candidate.spec.ts#L25) | 浏览器交互通过，原场景覆盖。键盘焦点进出和点击矩形不重叠；完整可访问性另评估 | 本轮五视口键盘 |
| AC-052 | RULE-009、RULE-019、RULE-023 | [事务](../app/tests/domain-transactions.unit.ts#L141)、[持久化](../app/tests/e2e/persistence.spec.ts#L179) | 持久化验证通过，原场景覆盖 | 5.6 辅助功能（组级） |
| AC-053 | RULE-019、RULE-020、RULE-023 | [事务](../app/tests/domain-transactions.unit.ts#L154)、[存储](../app/tests/storage.unit.ts#L12)、[存储](../app/tests/storage.unit.ts#L29)、[存储](../app/tests/storage.unit.ts#L36)、[持久化](../app/tests/e2e/persistence.spec.ts#L162) | 持久化验证通过，原场景覆盖。坏快照实测；浏览器权限拒绝走单元适配器注入 | 5.6 基础恢复（组级） |
| AC-054 | RULE-016、RULE-021、RULE-022、RULE-024 | [投影](../app/tests/domain-projections.unit.ts#L21)、[终止](../app/tests/e2e/termination.spec.ts#L122)、[图鉴报告](../app/tests/e2e/journal.spec.ts#L21)、[图鉴报告](../app/tests/e2e/journal.spec.ts#L47) | 浏览器交互通过，原场景覆盖 | 5.5 完成／图鉴／报告 |

最终执行 66 项 Vitest、82 项 Playwright，全部通过，0 失败、0 跳过。新增候选场景覆盖 AC-005 多株重排与槽位复用、AC-051 键盘与命中区域，以及两条招聘评审路径。公开部署、单独评审计时和完整可访问性审计待执行。见[最终测试报告](18_Final_Test_Report.md)。

## Phase 6.2 · 体验引导回归

保留 54 条冻结验收用例及原分类。新增 [quick-experience.spec.ts](../app/tests/e2e/quick-experience.spec.ts)，两条场景在桌面与窄屏项目各执行一次。验证五种实际视口、预演无写入、动作和日期驱动步骤、发芽与跨日恢复、正确图鉴和报告、同一会话导航、关闭不改快照、提前完成、逾期、刷新清除临时引导但保留事实，以及键盘 Escape 回焦。最终类型检查、生产构建通过，Vitest 66/66、Playwright 86/86，0 失败、0 跳过。UX-004、UX-005 等待产品负责人复验，UX-003 人工未检查。

## Phase 7 · 冻结及发布前回归

Phase 6.2 最终人工验收 12/12，由产品负责人报告。冻结版本为 rc.2，拟发布构建仅将页眉改为 MVP v1.0。用便携 Node 22.16.0 和 npm 10.9.2 实跑 `npm.cmd ci`、`npm.cmd run typecheck`、`npm.cmd test`、`npm.cmd run build`、`npm.cmd run test:e2e`。rc.2 和 MVP v1.0 构建均完成 66 项 Vitest、86 项 Playwright，0 失败、0 跳过。54 条原始用例及其既有验证层级保持。公开 HTTPS 来源的免登录、兼容性、真实业务和持久化仍待远程发布后验证。见[部署记录](19_Deployment_Report.md)。

## Phase 7 · 公开来源验证完成

[公开 Demo](https://jiajieja.github.io/procrastination-terrarium/)以 MVP v1.0 发布。保持 54 条用例及已记录的产品与本地自动化状态。独立追加公开层证据，未将公开核心流程抽测等同为 54 条逐条公开复测。

- 公开匿名 Chromium 1440／1024／768／390／320 px 与 Firefox／Playwright WebKit 390 px 的核心体验和导航通过。覆盖首次创建、推进、推迟、恢复、完成、图鉴及报告的公开业务结果。
- 公网 Chromium 390 px 补测 LocalStorage 刷新、同批逾期、改期、错误回滚、损坏快照、重置与示例持久化。公开资源与发布包 SHA-256 一致。
- 本地完整回归 66 项 Vitest、86 项 Playwright 均通过，0 失败、0 跳过。负责人最终在线复验待执行。

[部署与公开验收记录](19_Deployment_Report.md) · [公开截图](../assets/screenshots/phase7/)

