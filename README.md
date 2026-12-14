# 拖延生态缸

把一项有截止日期的任务种成一株植物。实际推进让它发芽、成长，主动推迟会让它受损，再次行动可以让它恢复。

**[在线体验 MVP v1.0](https://jiajieja.github.io/procrastination-terrarium/)** · 无需注册或安装

![拖延生态缸公开版首页](assets/screenshots/phase7/1440-home.png)

## 产品想解决什么

面向已经知道要做什么、也知道截止日期，却迟迟没有开始的人。项目的假设是，主动推迟的后果通常要等到截止日期临近才容易感受到。生态缸把其中一部分后果提前呈现出来，同时让用户看见重新行动带来的变化。

- **推迟前先看结果。** 预演并列展示当前和预计植物状态，也显示今天与明天的剩余时间。确认推迟后植物才受损，模拟日期保持原样。
- **把时间流逝与行为分开。** 只有用户明确确认才记录主动推迟；休息、受阻和未记录分别处理。用户当天改变主意并记录实际推进后，系统会按当日有效行为重算植物状态。
- **让任务结束后仍可回顾。** 按有效截止日期完成的植物会盛开并收入图鉴，逾期任务仍可查看报告。报告保留推进、推迟、暂停、恢复和改期记录，便于核对植物为何发生变化。

| 推迟前预演 | 确认后受损 | 跨日行动后恢复 |
| --- | --- | --- |
| ![当前与预计植物状态](assets/screenshots/phase7/390-preview.png) | ![确认推迟后的受损状态](assets/screenshots/phase7/390-damaged.png) | ![跨日推进后的恢复状态](assets/screenshots/phase7/390-recovered.png) |

## 快速体验

1. 在无痕窗口打开 [在线 Demo](https://jiajieja.github.io/procrastination-terrarium/)，点「开始快速体验」。从模拟 12 月 1 日开始，创建一项 12 月 5 日截止的任务。
2. 记录一句已完成的行动，观察植物发芽。模拟换日后，打开推迟预演并确认，核对植物受损且模拟日期保持原样。
3. 再模拟换日，记录一次实际推进，观察植物恢复。标记完成后，从盛开反馈打开图鉴和报告。刷新报告，确认历史仍可查看。

数据保存在当前浏览器的该网站中。清除网站数据会移除本地记录。

## 从原型到上线

早期版本已经能完成核心任务，但首次体验仍有三个缺口：用户需要自行理解植物与任务的关系，分辨模拟换日与主动推迟，还要查阅外部说明才知道下一步。本轮迭代把产品说明放进空缸首页，并加入可关闭的五步引导。引导根据已保存的任务、行为和结束结果显示下一步，用户仍通过正式操作完成每个步骤。

优化后的候选版本通过了产品负责人的 **12 项人工验收**。MVP v1.0 发布到 GitHub Pages 后，又在匿名浏览器上下文验证了核心旅程、刷新恢复、图鉴与报告。发布前通过 **66 项 Vitest** 和 **86 项 Playwright** 测试。现有证据覆盖独立操作和业务一致性，产品对现实拖延行为的长期影响仍待验证。

[首页改版前](assets/screenshots/phase6.2/390-before.png) · [首页改版后](assets/screenshots/phase6.2/390-after.png) · [公开版报告](assets/screenshots/phase7/1440-report.png) · [公开部署与验证记录](docs/19_Deployment_Report.md)

## 本地运行

正式应用位于 `app/`，使用 React、TypeScript、Vite 和 SVG。需要 Node.js 22.16+（22.x）或 24+。

```powershell
cd app
npm.cmd ci
npm.cmd run dev
```

在浏览器打开 Vite 输出的本机地址。构建及回归命令见[前端开发说明](app/README.md)。

| 目录 | 内容 |
| --- | --- |
| `app/` | 正式应用、领域规则与存储实现、单元及端到端测试 |
| `prototype/` | 早期交互和视觉原型 |
| `docs/` | [产品规则](docs/03_Product_Rules.md)、[验收追溯](docs/17_Rule_Test_Traceability.md)与[发布记录](docs/19_Deployment_Report.md) |
| `assets/screenshots/` | 各阶段的真实截图与迭代对照 |
| `release/phase7-v1.0/` | 独立静态发布包，对应 [GitHub Pages 发布仓库](https://github.com/Jiajieja/procrastination-terrarium) |
