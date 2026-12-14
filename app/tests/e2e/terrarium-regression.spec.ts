import { expect, test, type Page } from "@playwright/test";
import { advance, createTask, nextDay, notice, pause, postpone, slot } from "./terrarium-actions";

const title = "完成课程报告";
const note = "完成报告结构整理";
const date = (page: Page) => page.locator(".sim time");
const returnToTerrarium = (page: Page) =>
  page.getByRole("button", { name: "返回生态缸", exact: true }).click();
const expectDay = (page: Page, day: number) =>
  expect(date(page)).toHaveText(`2026 年 12 月 ${day} 日`);

test("BUG-001/002 静态原型标明模拟限制并提供正式应用入口", async ({ page }) => {
  await page.goto(new URL("../../../prototype/index.html", import.meta.url).href);
  await expect(page.getByText("此页仅切换预设场景。", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "推进到明天" })).toBeDisabled();
  await expect(page.getByRole("link", { name: "打开正式应用" })).toHaveAttribute(
    "href", "http://127.0.0.1:5173/#terrarium",
  );
});

test("A BUG-002 RULE-014 返回生态缸后保留幼苗和真实推进记录", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "缸里还没有植物" })).toBeVisible();
  await createTask(page, title, "2026-12-07");
  await expect(slot(page, title)).toHaveAccessibleName(`${title}，种子`);
  await slot(page, title).click();
  await advance(page, note);
  await expect(notice(page)).toContainText("种子发芽了");
  await returnToTerrarium(page);
  await expect(slot(page, title)).toHaveAttribute("aria-pressed", "false");
  await expect(slot(page, title)).toHaveAccessibleName(`${title}，幼苗`);
  await slot(page, title).click();
  await expect(page.locator(".subnote")).toContainText(note);
});

test("B BUG-001 RULE-009/019 连续换日保留不同任务的历史", async ({ page }) => {
  await page.goto("/");
  await createTask(page, title, "2026-12-07");
  await advance(page, note);
  await createTask(page, "提交读书笔记", "2026-12-07");
  await pause(page);
  await expectDay(page, 1);
  await nextDay(page);
  await expectDay(page, 2);
  await nextDay(page);
  await expectDay(page, 3);
  await expect(page.locator(".slot")).toHaveCount(2);
  await expect(slot(page, title)).toHaveAccessibleName(`${title}，幼苗`);
  await expect(slot(page, "提交读书笔记")).toHaveAccessibleName("提交读书笔记，种子");
  await expect(page.locator(".subnote")).toHaveText("今天尚未记录");
  await expect(page.locator(".detail-data")).toContainText("5 个日历日");
  await slot(page, title).click();
  await expect(page.locator(".detail-data")).toContainText("5 个日历日");
  await advance(page);
  await expect(slot(page, title)).toHaveAccessibleName(`${title}，成长`);
});

test("C BUG-001/002 RULE-004/014/019 跨日推迟、恢复和成长在返回后仍然生效", async ({ page }) => {
  await page.goto("/");
  await createTask(page, title, "2026-12-07");
  await advance(page, note);
  await returnToTerrarium(page);
  await expect(slot(page, title)).toHaveAccessibleName(`${title}，幼苗`);
  await nextDay(page);
  await expectDay(page, 2);
  await slot(page, title).click();
  await postpone(page);
  await returnToTerrarium(page);
  await expectDay(page, 2);
  await expect(slot(page, title)).toHaveAccessibleName(`${title}，幼苗 · 轻度衰败`);
  await nextDay(page);
  await expectDay(page, 3);
  await slot(page, title).click();
  await advance(page, "完成正文初稿");
  await expect(notice(page)).toContainText("恢复了一级");
  await returnToTerrarium(page);
  await expect(slot(page, title)).toHaveAccessibleName(`${title}，幼苗`);
  await nextDay(page);
  await expectDay(page, 4);
  await slot(page, title).click();
  await advance(page, "完成正文校对");
  await expect(slot(page, title)).toHaveAccessibleName(`${title}，成长`);
});

test("D BUG-002 RULE-001/005/013 一级导航保留品种、日期、受损和当天记录", async ({ page }) => {
  await page.goto("/");
  await createTask(page, title, "2026-12-07");
  const species = await page.locator(".task-region .panel-head p").innerText();
  await advance(page, note);
  await nextDay(page);
  await postpone(page);
  const nav = page.getByRole("navigation");
  await nav.getByRole("link", { name: "植物图鉴" }).click();
  await nav.getByRole("link", { name: "拖延成本报告" }).click();
  await nav.getByRole("link", { name: "生态缸", exact: true }).click();
  await expectDay(page, 2);
  await expect(slot(page, title)).toHaveAccessibleName(`${title}，幼苗 · 轻度衰败`);
  await slot(page, title).click();
  await expect(page.locator(".task-region .panel-head p")).toHaveText(species);
  await expect(page.locator(".subnote")).toHaveText("今天暂记为推迟。");
});

test("E BUG-002 RULE-004/013/014 同日修正的重算结果在返回后保持且不重复成长", async ({ page }) => {
  await page.goto("/");
  await createTask(page, title, "2026-12-07");
  await advance(page, note);
  await nextDay(page);
  await postpone(page);
  await advance(page, "写完首段");
  await expect(notice(page)).toContainText("暂记的受损已撤回");
  await expect(notice(page)).not.toContainText("恢复了一级");
  await returnToTerrarium(page);
  await expect(slot(page, title)).toHaveAccessibleName(`${title}，成长`);
  await slot(page, title).click();
  await advance(page, "重复提交");
  await expect(notice(page)).toHaveText("今天的推进已记录。");
  await expect(page.locator(".subnote")).toContainText("写完首段");
  await returnToTerrarium(page);
  await expect(slot(page, title)).toHaveAccessibleName(`${title}，成长`);
});
