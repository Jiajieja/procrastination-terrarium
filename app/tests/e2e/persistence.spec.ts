import { expect, test, type Page } from "@playwright/test";
import { SNAPSHOT_KEY } from "../../src/storage/SnapshotStore";
import { advance, createTask, nextDay, postpone, slot } from "./terrarium-actions";

const b = (p: Page, name: string) => p.getByRole("button", { name, exact: true });
const nav = (p: Page, name: string) => p.getByRole("navigation").getByRole("link", { name, exact: true }).click();
const detail = (p: Page) => p.locator("[data-task-detail]");
const report = (p: Page, title: string) => p.getByRole("link", { name: `查看报告：${title}`, exact: true });
const raw = (p: Page) => p.evaluate(key => localStorage.getItem(key), SNAPSHOT_KEY);
async function finish(p: Page) {
  await b(p, "标记完成").click();
  await b(p, "确认完成").click();
  await expect(p.getByRole("img", { name: /盛开/ })).toBeVisible();
}
async function deadline(p: Page, day: string) {
  await b(p, "修改截止日期").click();
  await p.getByLabel("新截止日期").fill(day);
  await b(p, "保存截止日期").click();
  await expect(p.getByRole("dialog")).toHaveCount(0);
}

test("A–E/R AC-037 retains active facts through reloads all the way to archived report", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("缸里还没有植物")).toBeVisible();
  await expect(page.locator(".sim time")).toHaveText("2026 年 12 月 1 日");
  expect(await raw(page)).toBeNull();
  await createTask(page, "完整旅程", "2026-12-05");
  await createTask(page, "另一项任务", "2026-12-08");
  await createTask(page, "先改期的任务", "2026-12-08");
  await deadline(page, "2026-12-09");
  const plant = slot(page, "完整旅程");
  await page.reload();
  await expect(plant).toHaveAccessibleName("完整旅程，种子");
  await expect(plant.locator("..")).toHaveAttribute("data-slot", "1");
  await plant.click();
  const species = await page.locator(".panel-head .small").textContent();
  await advance(page, "写了提纲");
  await page.reload();
  await expect(plant).toHaveAccessibleName("完整旅程，幼苗");
  await plant.click();
  await expect(page.locator(".panel-head .small")).toHaveText(species!);
  await nextDay(page);
  await postpone(page);
  const before = await raw(page);
  await page.reload();
  expect(await raw(page)).toBe(before);
  await expect(plant).toHaveAccessibleName("完整旅程，幼苗 · 轻度衰败");
  await expect(slot(page, "另一项任务").locator("..")).toHaveAttribute("data-slot", "2");
  await slot(page, "先改期的任务").click();
  await expect(page.getByText(/原始截止日期.*12 月 8 日.*已改期 1 次/)).toBeVisible();
  await plant.click();
  await expect(page.getByText("今天暂记为推迟。")).toBeVisible();
  await advance(page, "当天修正");
  await expect(plant).toHaveAccessibleName("完整旅程，成长");
  await nextDay(page);
  await postpone(page);
  await nextDay(page);
  await advance(page, "跨日恢复");
  await deadline(page, "2026-12-06");
  await page.reload();
  await expect(page.locator(".sim time")).toHaveText("2026 年 12 月 4 日");
  await expect(plant).toHaveAccessibleName("完整旅程，成长");
  await expect(slot(page, "另一项任务")).toHaveAccessibleName("另一项任务，种子");
  await plant.click();
  await expect(page.getByText(/原始截止日期.*12 月 5 日.*已改期 1 次/)).toBeVisible();
  await finish(page);
  await b(page, "查看植物图鉴").click();
  await detail(page).getByRole("link", { name: "查看行为报告" }).click();
  await page.reload();
  await expect(detail(page)).toContainText("推进类日 3 · 主动推迟日 1");
  await expect(detail(page)).toContainText("恢复日 1");
  await expect(detail(page)).toContainText("跨日恢复");
  await detail(page).getByRole("link", { name: "返回生态缸" }).click();
  await expect(plant).toHaveCount(0);
  await expect(slot(page, "另一项任务")).toBeVisible();
});

test("F AC-026 preserves all three dated changes", async ({ page }) => {
  await page.goto("/");
  for (let i = 1; i < 5; i++) await nextDay(page);
  await createTask(page, "三次改期");
  for (const day of [13, 11, 10]) await deadline(page, `2026-12-${day}`);
  await page.reload();
  await nav(page, "拖延成本报告");
  await report(page, "三次改期").click();
  await expect(detail(page).locator(".deadline-history li")).toHaveText([
    /10 日 → .*13 日 · 延期 3 天/, /13 日 → .*11 日 · 提前 2 天/, /11 日 → .*10 日 · 提前 1 天/,
  ]);
  await expect(detail(page)).toContainText("改期 3 次 · 累计延期 3 天 · 累计提前 3 天 · 净变更 0 天");
});

test("G/I/K AC-035/050 reopens the exact bloom and can retry failed archive", async ({ page, context }) => {
  await page.goto("/");
  await createTask(page, "待归档");
  await finish(page);
  const snapshot = await raw(page);
  await page.close();
  const p = await context.newPage();
  await p.goto("/#report");
  await expect(p.getByRole("img", { name: /盛开/ })).toBeVisible();
  expect(await raw(p)).toBe(snapshot);
  await p.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (...args) {
      Storage.prototype.setItem = original;
      throw new Error(args[0]);
    };
  });
  await b(p, "查看植物图鉴").click();
  await expect(p.getByText("本批反馈仍保留。请重试归档。")).toBeVisible();
  expect(await raw(p)).toBe(snapshot);
  await b(p, "查看植物图鉴").click();
  await expect(detail(p)).toContainText("已归档");
  await p.reload();
  await expect(detail(p).getByRole("heading", { name: "待归档", exact: true })).toBeVisible();
  await expect(detail(p)).toContainText("已归档");
  await expect(p.getByRole("region", { name: "已收录植物" }).getByRole("article")).toHaveCount(1);
  await nav(p, "生态缸");
  await expect(p.getByText("当前没有进行中的任务")).toBeVisible();
  await expect(p.getByRole("img", { name: /盛开/ })).toHaveCount(0);
});

test("H/J/L/N AC-036/040 rolls back failed rollover, resumes the sorted batch and freezes report", async ({ page }) => {
  await page.goto("/");
  for (const title of ["第一株", "第二株"]) await createTask(page, title, "2026-12-01");
  const before = await raw(page);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function () {
      Storage.prototype.setItem = original;
      throw new DOMException("已满", "QuotaExceededError");
    };
  });
  await b(page, "推进到明天").click();
  await expect(page.getByRole("alert")).toContainText("未保存");
  await expect(page.locator(".sim time")).toHaveText("2026 年 12 月 1 日");
  expect(await raw(page)).toBe(before);
  await nextDay(page);
  await expect(page.getByText("2 株植物已结束")).toBeVisible();
  const ended = await raw(page);
  await page.reload();
  const list = page.getByRole("list", { name: "批次任务" });
  await expect(list.getByRole("button")).toHaveText(["第一株 · 枯萎", "第二株 · 枯萎"]);
  expect(await raw(page)).toBe(ended);
  await list.getByRole("button", { name: "第二株 · 枯萎" }).click();
  await b(page, "查看行为报告").click();
  await expect(detail(page)).toContainText("第二株");
  await expect(detail(page)).toContainText("未记录日 1");
  const prior = await detail(page).innerText();
  await nav(page, "生态缸");
  await nextDay(page);
  await nav(page, "植物图鉴");
  await expect(page.getByText("图鉴里还没有植物")).toBeVisible();
  await nav(page, "拖延成本报告");
  await report(page, "第二株").click();
  await page.reload();
  await expect.poll(() => detail(page).innerText()).toBe(prior);
  await expect(detail(page).getByRole("button")).toHaveCount(0);
  await expect(detail(page).getByRole("link", { name: "查看植物图鉴" })).toHaveCount(0);
});

test("M AC-053 invalid and incompatible data stays intact without auto-reset", async ({ page }) => {
  await page.goto("/");
  for (const value of ["not json", JSON.stringify({ version: 12 }), JSON.stringify({ version: 1, facts: {} })]) {
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [SNAPSHOT_KEY, value]);
    await page.reload();
    await expect(page.getByRole("alert")).toContainText("原记录仍保留");
    await expect(page.locator(".slot")).toHaveCount(0);
    expect(await raw(page)).toBe(value);
  }
  await b(page, "重置本地数据").click();
  await b(page, "取消").click();
  expect(await raw(page)).toBe(JSON.stringify({ version: 1, facts: {} }));
  await b(page, "重置本地数据").click();
  await b(page, "清除并重置").click();
  await expect(page.getByText("缸里还没有植物")).toBeVisible();
});

test("O/P AC-052 example is opt-in, persists and can be reset without clearing other keys", async ({ page }) => {
  await page.goto("/");
  await page.getByText("演示辅助", { exact: true }).click();
  await b(page, "加载示例任务").click();
  await expect(page.getByText(/提交阅读笔记 · 示例数据/)).toBeVisible();
  await expect(b(page, "加载示例任务")).toHaveCount(0);
  await page.reload();
  await expect(slot(page, "提交阅读笔记")).toHaveCount(1);
  await slot(page, "提交阅读笔记").click();
  await advance(page, "合法示例操作");
  await nextDay(page);
  await page.evaluate(() => localStorage.setItem("unrelated", "keep"));
  await page.getByText("演示辅助", { exact: true }).click();
  const snapshot = await raw(page);
  await b(page, "重置本地数据").click();
  await b(page, "取消").click();
  expect(await raw(page)).toBe(snapshot);
  await b(page, "重置本地数据").click();
  await Promise.all([page.waitForEvent("load"), b(page, "清除并重置").click()]);
  await expect(page.locator(".sim time")).toHaveText("2026 年 12 月 1 日");
  await page.reload();
  await expect(page.getByText("缸里还没有植物")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("unrelated"))).toBe("keep");
  await createTask(page, "个人任务");
  await page.getByText("演示辅助", { exact: true }).click();
  await expect(b(page, "加载示例任务")).toHaveCount(0);
});

test("Q/AC-004/046 same-name and same-species task buttons link independently after reload", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => .875; });
  await page.goto("/");
  await createTask(page, "同名任务", "2026-12-05");
  await createTask(page, "同名任务", "2026-12-06");
  await page.reload();
  const plants = slot(page, "同名任务");
  await expect(plants).toHaveCount(2);
  const p1 = plants.first();
  await p1.click();
  await expect(page.locator(".panel-head .small")).toHaveText("郁金香");
  await advance(page, "第一株笔记");
  await nextDay(page);
  await postpone(page);
  await nextDay(page);
  await finish(page);
  await b(page, "返回生态缸").click();
  await plants.first().click();
  await expect(page.locator(".panel-head .small")).toHaveText("郁金香");
  await advance(page, "第二株笔记");
  await finish(page);
  await b(page, "查看植物图鉴").click();
  await expect(page).toHaveURL(/#collection\?task=/);
  await page.reload();
  const entries = page.getByRole("region", { name: "已收录植物" }).getByRole("article");
  await expect(entries).toHaveCount(2);
  await page.reload();
  await expect(entries).toHaveCount(2);
  await nav(page, "拖延成本报告");
  const links = report(page, "同名任务");
  await expect(links).toHaveCount(2);
  await links.first().focus();
  await page.keyboard.press("Enter");
  await expect(detail(page)).toContainText("第一株笔记");
  await expect(detail(page)).toContainText("主动推迟日 1");
  await links.last().click();
  await expect(detail(page)).toContainText("第二株笔记");
  await expect(detail(page)).not.toContainText("第一株笔记");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
});

test("AC-038 prevents stale tabs from advancing and ignores actual date", async ({ page, context }) => {
  await page.goto("/");
  const other = await context.newPage();
  await other.clock.setFixedTime(new Date("2038-04-21T10:00:00Z"));
  await other.goto("/");
  await nextDay(page);
  await expect(other.getByRole("alert")).toContainText("另一个标签页更新");
  await b(other, "重新加载").click();
  await expect(other.locator(".sim time")).toHaveText("2026 年 12 月 2 日");
  await expect(page.locator(".sim time")).toHaveText("2026 年 12 月 2 日");
});

test("AC-048 persists species at random interval boundaries", async ({ page }) => {
  await page.goto("/");
  // A fixed draw per creation isolates the test from unrelated random calls.
  const species = ["波斯菊", "向日葵", "薰衣草", "郁金香", "郁金香"];
  for (const [index, draw] of [0, .25, .5, .75, .999999].entries()) {
    await page.evaluate(draw => { Math.random = () => draw; }, draw);
    await createTask(page, `抽取 ${index}`);
    await expect(page.locator(".panel-head .small")).toHaveText(species[index]);
  }
  await page.reload();
  for (const [index, name] of species.entries()) {
    await slot(page, `抽取 ${index}`).click();
    await expect(page.locator(".panel-head .small")).toHaveText(name);
  }
});

