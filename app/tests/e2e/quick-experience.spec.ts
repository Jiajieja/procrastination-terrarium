import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { SNAPSHOT_KEY } from "../../src/storage/SnapshotStore";
import { createTask, nextDay, slot } from "./terrarium-actions";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const guide = (page: Page) => page.getByRole("region", { name: "快速体验", exact: true });
const nav = (page: Page, name: string) => page.getByRole("navigation").getByRole("link", { name, exact: true }).click();
const snapshot = (page: Page) => page.evaluate(key => localStorage.getItem(key), SNAPSHOT_KEY);
const step = (page: Page, number: number) => expect(guide(page)).toContainText(`第 ${number} 步，共 5 步`);

async function capture(page: Page, file: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
  if (!process.env.TERRARIUM_GUIDE_SCREENSHOTS) return;
  const folder = resolve("../assets/screenshots/phase6.2");
  mkdirSync(folder, { recursive: true });
  await page.screenshot({ path: resolve(folder, `${page.viewportSize()!.width}-${file}.png`), fullPage: true, animations: "disabled" });
}

test("guided journey creates and changes only real business facts in five viewports", async ({ browser, baseURL }, project) => {
  test.setTimeout(120_000);
  for (const width of project.project.name === "desktop" ? [1440, 1024, 768] : [390, 320]) {
    const page = await browser.newPage({ baseURL, viewport: { width, height: 900 }, reducedMotion: "reduce" });
    try {
      await page.goto("/");
      await expect(page.getByRole("heading", { name: "你对任务的每一次选择，都会改变一株植物。" })).toBeVisible();
      await expect(page.getByRole("list", { name: "任务如何改变植物" }).getByRole("listitem")).toHaveText(["创建任务", "实际行动", "主动推迟", "重新行动"]);
      await expect(button(page, "创建自己的任务")).toBeVisible();
      await expect(page.getByText("Demo时间控制", { exact: true })).toBeVisible();
      await expect(page.getByText(/每次推进一个自然日；换日不等于主动推迟/)).toBeVisible();
      await capture(page, "after");
      await button(page, "开始快速体验").click();
      await step(page, 1);
      expect(await snapshot(page)).toBeNull();
      await capture(page, "step-1");
      await button(page, "种下体验任务").click();
      await expect(page.getByLabel("任务名称")).toBeFocused();
      await page.getByLabel("任务名称").fill("体验报告");
      await page.getByLabel("截止日期", { exact: true }).fill("2026-12-05");
      await button(page, "放入生态缸").click();
      const plant = slot(page, "体验报告");
      await expect(plant).toHaveAccessibleName("体验报告，种子");
      await step(page, 2);
      await capture(page, "step-2");
      await button(page, "记录第一步").focus();
      await page.keyboard.press("Enter");
      await expect(page.getByLabel("今天已经做了什么？")).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(button(page, "记录第一步")).toBeFocused();
      await button(page, "记录第一步").click();
      await page.getByLabel("今天已经做了什么？").fill("写出提纲");
      await button(page, "记录这一步").click();
      await expect(plant).toHaveAccessibleName("体验报告，幼苗");
      await step(page, 3);
      await capture(page, "step-3-after-advance");
      await button(page, "模拟进入下一天").click();
      await expect(page.locator(".sim time")).toHaveText("2026 年 12 月 2 日");
      const beforePreview = await snapshot(page);
      await button(page, "打开推迟预演").click();
      await expect(page.getByText("预计变化尚未发生。")).toBeVisible();
      await expect(plant).toHaveAccessibleName("体验报告，幼苗");
      expect(await snapshot(page)).toBe(beforePreview);
      await capture(page, "step-3-preview");
      await button(page, "确认今天先推迟").click();
      await expect(plant).toHaveAccessibleName("体验报告，幼苗 · 轻度衰败");
      await step(page, 4);
      await expect(page.locator(".sim time")).toHaveText("2026 年 12 月 2 日");
      await capture(page, "step-4-damaged");
      await button(page, "模拟进入下一天").click();
      await expect(page.locator(".sim time")).toHaveText("2026 年 12 月 3 日");
      await button(page, "记录推进并观察恢复").click();
      await page.getByLabel("今天已经做了什么？").fill("整理正文");
      await button(page, "记录这一步").click();
      await step(page, 5);
      await expect(page.getByRole("status")).toContainText("恢复");
      await capture(page, "step-5-recovered");
      await button(page, "打开完成确认").click();
      await button(page, "确认完成").click();
      await expect(page.getByRole("img", { name: /盛开/ })).toBeVisible();
      await capture(page, "step-5-feedback");
      await button(page, "查看植物图鉴").click();
      const detail = page.locator("[data-task-detail]");
      await expect(detail.getByRole("heading", { name: "体验报告" })).toBeVisible();
      await detail.getByRole("link", { name: "查看行为报告" }).click();
      await expect(detail).toContainText("推进类日 2 · 主动推迟日 1");
      await expect(detail).toContainText("恢复日 1");
      await capture(page, "report");
      await detail.getByRole("link", { name: "返回生态缸" }).click();
      const saved = await snapshot(page);
      await expect(guide(page).getByRole("link", { name: "回顾体验报告" })).toBeVisible();
      await button(page, "关闭引导").click();
      expect(await snapshot(page)).toBe(saved);
      await page.reload();
      await expect(guide(page)).toHaveCount(0);
      expect(await snapshot(page)).toBe(saved);
    } finally { await page.close(); }
  }
});

test("existing records, task switching, early completion and expiry keep guidance optional", async ({ page }) => {
  await page.goto("/");
  await createTask(page, "已有任务");
  await createTask(page, "今日到期", "2026-12-01");
  const original = await snapshot(page);
  await button(page, "开始快速体验").click();
  await expect(guide(page)).toContainText("体验任务：今日到期");
  await slot(page, "已有任务").click();
  await expect(guide(page)).toContainText("体验任务：今日到期");
  await nav(page, "拖延成本报告");
  await nav(page, "生态缸");
  await expect(guide(page)).toContainText("体验任务：今日到期");
  expect(await snapshot(page)).toBe(original);
  await nextDay(page);
  await expect(guide(page)).toContainText("这个任务已逾期");
  await expect(guide(page).getByRole("button", { name: "模拟进入下一天" })).toHaveCount(0);
  await button(page, "返回生态缸").click();
  await expect(guide(page).getByRole("link", { name: "回顾体验报告" })).toBeVisible();
  await button(page, "关闭引导").click();
  await slot(page, "已有任务").click();
  await button(page, "开始快速体验").click();
  await button(page, "标记完成").click();
  await button(page, "确认完成").click();
  await expect(guide(page)).toContainText("任务已完成");
  await expect(guide(page)).not.toContainText("让植物发芽 · 已完成");
  await expect(guide(page).getByRole("button", { name: "记录第一步" })).toHaveCount(0);
  await page.reload();
  await expect(guide(page)).toHaveCount(0);
  await expect(page.getByRole("img", { name: /盛开/ })).toBeVisible();
});

