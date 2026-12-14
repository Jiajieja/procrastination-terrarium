import { expect, test, type Page } from "@playwright/test";
import { advance, createTask, nextDay, pause, postpone } from "./terrarium-actions";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const route = (page: Page, name: string) => page.getByRole("navigation").getByRole("link", { name, exact: true }).click();
const report = (page: Page) => page.locator("[data-task-detail]");
const listing = (page: Page) => page.getByRole("region", { name: "任务历史" });
const gallery = (page: Page) => page.getByRole("region", { name: "已收录植物" });
async function finish(page: Page, target: "查看植物图鉴" | "查看行为报告" | "返回生态缸") {
  await button(page, "标记完成").click();
  await button(page, "确认完成").click();
  await expect(page.getByRole("img", { name: /盛开/ })).toBeVisible();
  await button(page, target).click();
}
async function change(page: Page, day: string) {
  await button(page, "修改截止日期").click();
  await page.getByLabel("新截止日期").fill(day);
  await button(page, "保存截止日期").click();
}

test("A/B/C/H AC-017/054 completion survives archive, direct links and top navigation", async ({ page }) => {
  await page.goto("/");
  await route(page, "植物图鉴");
  await expect(page.getByText("图鉴里还没有植物")).toBeVisible();
  await route(page, "生态缸");
  await createTask(page, "验收报告", "2026-12-07");
  await advance(page, "整理完成报告结构");
  await finish(page, "查看行为报告");
  await expect(report(page)).toContainText("整理完成报告结构");
  await expect(report(page)).toContainText("推进类日 1 · 主动推迟日 0");
  await expect(report(page)).toContainText("原计划内完成");
  await expect(report(page)).toContainText("有效截止日期2026 年 12 月 7 日");
  await report(page).getByRole("link", { name: "返回生态缸" }).click();
  await expect(page.getByText("当前没有进行中的任务")).toBeVisible();
  await expect(page.locator(".slot")).toHaveCount(0);
  await route(page, "植物图鉴");
  await expect(gallery(page).getByRole("article")).toHaveCount(1);
  await gallery(page).getByRole("link", { name: "查看成长历程" }).click();
  await expect(report(page)).toContainText("发芽");
  await expect(report(page)).toContainText("盛开");
  await route(page, "拖延成本报告");
  await expect(listing(page).getByRole("link", { name: "查看报告：验收报告" })).toBeVisible();
  await listing(page).getByRole("link", { name: "查看报告：验收报告" }).click();
  await expect(report(page)).toContainText("整理完成报告结构");
});

test("D/E AC-017/028/054 extends past the original deadline and shows a direct completion without invented growth", async ({ page }) => {
  await page.goto("/");
  await createTask(page, "延期交稿", "2026-12-05");
  await change(page, "2026-12-08");
  await postpone(page);
  for (let day = 1; day < 7; day++) await nextDay(page);
  await finish(page, "查看植物图鉴");
  await expect(report(page)).toContainText("延期后完成");
  await expect(report(page)).toContainText("12 月 5 日 · 有效截止日期 2026 年 12 月 8 日");
  const steps = report(page).getByRole("list", { name: "植物成长历程" });
  await expect(steps).toContainText("盛开");
  await expect(steps).not.toContainText("发芽");
  await expect(gallery(page).getByRole("article")).toHaveCount(1);
  await report(page).getByRole("link", { name: "查看行为报告" }).click();
  await expect(report(page)).toContainText("推进类日 1 · 主动推迟日 1");
  await expect(report(page)).toContainText("首次实际推进日期 未单独记录");
  await expect(report(page)).toContainText("恢复日 0");
  await expect(report(page).locator(".deadline-history li")).toContainText("延期 3 天");
  await route(page, "拖延成本报告");
  await listing(page).getByRole("link", { name: "查看报告：延期交稿", exact: true }).click();
  await expect(report(page)).toContainText("延期后完成");
});

test("F/K AC-045 expired report remains stable and the gallery stays empty", async ({ page }) => {
  await page.goto("/");
  await createTask(page, "逾期随笔", "2026-12-01");
  await pause(page);
  await nextDay(page);
  await button(page, "查看行为报告").click();
  await expect(report(page)).toContainText("逾期 · 枯萎");
  await expect(report(page)).toContainText("暂停或受阻日 1 · 未记录日 0");
  await expect(report(page)).toContainText("至 2026 年 12 月 1 日");
  const url = page.url(), before = await report(page).innerText();
  await route(page, "植物图鉴");
  await expect(page.getByText("图鉴里还没有植物")).toBeVisible();
  await route(page, "生态缸");
  await nextDay(page);
  await nextDay(page);
  await route(page, "拖延成本报告");
  await listing(page).getByRole("link", { name: "查看报告：逾期随笔" }).click();
  await expect(page).toHaveURL(url);
  await expect.poll(() => report(page).innerText()).toBe(before);
});

test("G/M RULE-005/021 same-species records and invalid routes stay isolated", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.goto("/");
  await createTask(page, "同品种甲");
  await finish(page, "返回生态缸");
  await createTask(page, "同品种乙");
  await advance(page, "乙的独立记录");
  await finish(page, "查看植物图鉴");
  await expect(gallery(page).getByText(/波斯菊/)).toHaveCount(2);
  await expect(gallery(page).getByRole("article")).toHaveCount(2);
  const go = async (name: string) => {
    await gallery(page).getByRole("article").filter({ hasText: name }).getByRole("link", { name: "查看成长历程" }).click();
    await expect(report(page).getByRole("heading", { name, exact: true })).toBeFocused();
  };
  await go("同品种甲");
  const hash = page.url();
  await go("同品种乙");
  await page.goBack();
  await expect(page).toHaveURL(hash);
  await page.goForward();
  await expect(report(page)).toContainText("乙的独立记录");
  await page.evaluate(() => { location.hash = "#report?task=unknown"; });
  await expect(page.getByText("当前会话中找不到这项任务。")).toBeVisible();
  await expect(report(page)).toHaveCount(0);
  await listing(page).getByRole("link", { name: "查看报告：同品种甲" }).click();
  await expect(report(page)).not.toContainText("乙的独立记录");
});

test("I/L AC-042/043 uses the five-day observation and settles only actual facts", async ({ page }) => {
  await page.goto("/");
  for (let day = 1; day < 6; day++) await nextDay(page);
  await createTask(page, "五天观察", "2026-12-10");
  await advance(page, "完成主题");
  await nextDay(page);
  await postpone(page);
  await page.getByRole("link", { name: "查看行为报告" }).click();
  await expect(report(page)).toContainText("主动推迟 · 当日暂记");
  await expect(report(page)).toContainText("主动推迟日 0");
  await expect(report(page)).toContainText("当前剩余日历日4 个日历日");
  await route(page, "生态缸");
  await nextDay(page);
  await page.getByRole("button", { name: /^五天观察，/ }).click();
  await pause(page);
  await nextDay(page);
  await nextDay(page);
  await advance(page, "完成正文");
  await finish(page, "查看行为报告");
  await expect(report(page)).toContainText("原始截止窗口5 个日历日");
  await expect(report(page)).toContainText("推进类日 2 · 主动推迟日 1");
  await expect(report(page)).toContainText("暂停或受阻日 1 · 未记录日 1 · 恢复日 1");
  await expect(report(page)).toContainText("实际推进 · 同日完成");
  await expect(report(page)).toContainText("恢复一级 · 盛开");
});

test("J/N AC-026 and AC-029/030 change history and labels including at 320 px", async ({ page }, info) => {
  if (info.project.name === "narrow") await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/");
  for (let day = 1; day < 5; day++) await nextDay(page);
  await createTask(page, "三次改期");
  for (const day of [13, 11, 10]) await change(page, `2026-12-${day}`);
  await page.getByRole("link", { name: "查看行为报告" }).click();
  await expect(report(page).locator(".deadline-history li")).toHaveText([
    /10 日 → .*13 日 · 延期 3 天/, /13 日 → .*11 日 · 提前 2 天/, /11 日 → .*10 日 · 提前 1 天/,
  ]);
  await expect(report(page)).toContainText("改期 3 次 · 累计延期 3 天 · 累计提前 3 天 · 净变更 0 天");
  await report(page).getByRole("link", { name: "返回生态缸" }).click();
  await createTask(page, "提前交付");
  await change(page, "2026-12-05");
  await finish(page, "查看植物图鉴");
  await expect(report(page)).toContainText("原计划内完成");
  await expect(report(page)).toContainText("提前改期后按时完成");
  await report(page).getByRole("link", { name: "查看行为报告" }).click();
  await expect(report(page)).toContainText("首次实际推进日期 未单独记录");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
  await route(page, "生态缸");
  await createTask(page, "改过但原计划内");
  await change(page, "2026-12-13");
  for (let day = 5; day < 9; day++) await nextDay(page);
  await finish(page, "查看植物图鉴");
  await expect(report(page)).toContainText("曾改期");
  await expect(report(page)).toContainText("原计划内完成");
});
