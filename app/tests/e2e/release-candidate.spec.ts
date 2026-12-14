import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { advance, createTask, nextDay, postpone, slot } from "./terrarium-actions";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const nav = (page: Page, name: string) => page.getByRole("navigation").getByRole("link", { name, exact: true }).click();
const detail = (page: Page) => page.locator("[data-task-detail]");
const longTitle = "完成多任务窄屏回归报告并核对所有植物的稳定位置与可独立点击区域".repeat(3);

async function evidence(page: Page, label: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
  if (!process.env.TERRARIUM_RC_SCREENSHOTS) return;
  const directory = resolve("../assets/screenshots/phase6");
  mkdirSync(directory, { recursive: true });
  await page.screenshot({ path: resolve(directory, `${page.viewportSize()!.width}-${label}.png`), fullPage: true, animations: "disabled" });
}

async function complete(page: Page) {
  await button(page, "标记完成").click();
  await button(page, "确认完成").click();
  await expect(page.getByRole("img", { name: /盛开/ })).toBeVisible();
}

test("AC-005/051 release layout, hit targets, keyboard and released slot under load", async ({ browser }, info) => {
  test.setTimeout(120_000);
  for (const width of info.project.name === "desktop" ? [1440, 1024, 768] : [390, 320]) {
    const page = await browser.newPage({ baseURL: "http://127.0.0.1:4173",
      viewport: { width, height: width >= 768 ? 1000 : 844 }, reducedMotion: "reduce" });
    try {
      await page.goto("/");
      await expect(page.getByText("缸里还没有植物")).toBeVisible();
      const first = slot(page, "第一株");
      await createTask(page, "第一株", "2026-12-03");
      const offset = (target: ReturnType<typeof slot>) => target.evaluate(element => {
        const bounds = element.getBoundingClientRect();
        const bed = element.closest(".tank-bed")!.getBoundingClientRect();
        return [bounds.x - bed.x, bounds.y - bed.y];
      });
      const initial = await offset(first);
      for (let index = 2; index <= 16; index++) {
        // Deterministic plant choice while all facts are created through the UI.
        await page.evaluate(draw => { Math.random = () => draw; }, ((index - 2) % 4) / 4);
        await createTask(page, index === 16 ? longTitle : `任务 ${index}`, index <= 4 ? "2026-12-03" : "2026-12-06");
        if ([4, 8, 12, 16].includes(index)) {
          await expect(page.locator(".slot")).toHaveCount(index);
          expect(await offset(first)).toEqual(initial);
        }
      }
      const last = slot(page, longTitle);
      await button(page, "返回生态缸").click();
      const tank = page.getByRole("region", { name: "共享生态缸" });
      await expect(tank).toHaveCount(1);
      const hit = await page.locator(".slot").evaluateAll(elements => {
        const rects = elements.map(element => element.getBoundingClientRect());
        return rects.flatMap((a, i) => rects.slice(i + 1).filter(b =>
          Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 &&
          Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5).map(() => i + 1));
      });
      expect(hit, `${width}px overlapping slot indexes`).toEqual([]);
      await first.focus();
      for (let index = 2; index <= 16; index++) await page.keyboard.press("Tab");
      await expect(last).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading", { name: longTitle, exact: true })).toBeFocused();
      const advanceButton = button(page, "今天做一点");
      for (let i = 0; i < 6 && !(await advanceButton.evaluate(element => element === document.activeElement)); i++) {
        await page.keyboard.press("Tab");
      }
      await expect(advanceButton).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByLabel("今天已经做了什么？")).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(advanceButton).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(last).toBeFocused();
      await last.click();
      const stable = await offset(last);
      await expect(page.getByRole("heading", { name: longTitle, exact: true })).toBeVisible();
      await evidence(page, "16-plants");
      await first.click();
      await complete(page);
      await button(page, "返回生态缸").click();
      await createTask(page, "复用种子", "2026-12-06");
      await expect(slot(page, "复用种子").locator("..")).toHaveAttribute("data-slot", "1");
      expect(await offset(last)).toEqual(stable);
      for (let day = 1; day <= 3; day++) await nextDay(page);
      await expect(page.getByRole("list", { name: "批次任务" }).getByRole("button")).toHaveText([
        "任务 2 · 枯萎", "任务 3 · 枯萎", "任务 4 · 枯萎",
      ]);
      await button(page, "返回生态缸").click();
      await expect(page.locator(".slot")).toHaveCount(13);
    } finally { await page.close(); }
  }
});

test("JOURNEY A–J production walkthrough with and without example and responsive evidence", async ({ browser }, info) => {
  test.setTimeout(120_000);
  for (const width of info.project.name === "desktop" ? [1440, 1024, 768] : [390, 320]) {
    const page = await browser.newPage({ baseURL: "http://127.0.0.1:4173",
      viewport: { width, height: width >= 768 ? 1000 : 844 }, reducedMotion: "reduce" });
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    page.on("requestfailed", request => errors.push(request.url()));
    page.on("response", response => { if (response.status() >= 400) errors.push(response.url()); });
    const remote: string[] = [];
    page.on("request", request => { if (!request.url().startsWith("http://127.0.0.1:4173/")) remote.push(request.url()); });
    try {
      await page.goto("/#collection");
      await expect(page.getByText("图鉴里还没有植物")).toBeVisible();
      await nav(page, "生态缸");
      await expect(page.getByRole("heading", { name: "缸里还没有植物" })).toBeVisible();
      await evidence(page, "empty");
      const example = width === 1440 || width === 390;
      const other = example ? "提交阅读笔记" : "保留到期任务";
      if (example) {
        await page.getByText("演示辅助", { exact: true }).click();
        await button(page, "加载示例任务").click();
        await expect(page.getByText(/提交阅读笔记 · 示例数据/)).toBeVisible();
      } else await createTask(page, other, "2026-12-03");
      const title = "课程报告";
      await createTask(page, title, "2026-12-02");
      await expect(slot(page, title)).toHaveAccessibleName("课程报告，种子");
      await evidence(page, "seed");
      await advance(page, "列出了三个小标题");
      await nextDay(page);
      await button(page, "今天先推迟").click();
      await expect(page.getByText("预计变化尚未发生。")).toBeVisible();
      await expect(page.getByText("今天剩 1 天")).toBeVisible();
      await expect(page.getByText("明天剩 0 天")).toBeVisible();
      await evidence(page, "preview");
      await button(page, "确认今天先推迟").click();
      await expect(slot(page, title)).toHaveAccessibleName("课程报告，幼苗 · 轻度衰败");
      await expect(page.locator(".sim time")).toHaveText("2026 年 12 月 2 日");
      await evidence(page, "damaged");
      await button(page, "修改截止日期").click();
      await page.getByLabel("新截止日期").fill("2026-12-03");
      await evidence(page, "deadline");
      await button(page, "保存截止日期").click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await nextDay(page);
      await advance(page, "整理并完成正文");
      await expect(slot(page, title)).toHaveAccessibleName("课程报告，幼苗");
      await expect(page.getByRole("status")).toContainText("恢复");
      await evidence(page, "recovered");
      await complete(page);
      await expect(page.getByRole("heading", { name: "延期后完成" })).toBeVisible();
      await evidence(page, "extended-bloom");
      await button(page, "查看植物图鉴").click();
      await expect(detail(page)).toContainText("恢复一级");
      await evidence(page, "gallery");
      await detail(page).getByRole("link", { name: "查看行为报告" }).click();
      await expect(detail(page)).toContainText("推进类日 2 · 主动推迟日 1");
      await expect(detail(page)).toContainText("恢复日 1");
      await page.reload();
      await expect(detail(page)).toContainText("整理并完成正文");
      await evidence(page, "report");
      await detail(page).getByRole("link", { name: "返回生态缸" }).click();
      await expect(slot(page, title)).toHaveCount(0);
      await createTask(page, "按时交付", "2026-12-03");
      await complete(page);
      await expect(page.getByRole("heading", { name: "原计划内完成" })).toBeVisible();
      await evidence(page, "on-time-bloom");
      await button(page, "返回生态缸").click();
      await nextDay(page);
      await expect(slot(page, other)).toHaveAccessibleName(`${other}，枯萎`);
      await evidence(page, "wilt");
      await button(page, "查看行为报告").click();
      await expect(detail(page)).toContainText("当前任务未收录图鉴");
      await expect(detail(page)).toContainText("主动推迟日 0");
      expect(errors).toEqual([]);
      expect(remote).toEqual([]);
    } finally { await page.close(); }
  }
});
