import { expect, test, type Page } from "@playwright/test";
import { advance, createTask, nextDay, postpone, slot } from "./terrarium-actions";

const buttons = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const heading = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });
async function openDeadline(page: Page) {
  await buttons(page, "修改截止日期").click();
  return page.getByRole("dialog");
}
async function change(page: Page, date: string, preview?: string) {
  const form = await openDeadline(page);
  await form.getByLabel("新截止日期").fill(date);
  if (preview) await expect(form.getByText(preview)).toBeVisible();
  await form.getByRole("button", { name: "保存截止日期" }).click();
  await expect(form).toHaveCount(0);
}
async function complete(page: Page) {
  await buttons(page, "标记完成").click();
  await buttons(page, "确认完成").click();
  await expect(page.getByRole("img", { name: /盛开/ })).toBeVisible();
}
const report = (page: Page) => buttons(page, "查看行为报告").click();
const home = (page: Page) => page.getByRole("navigation").getByRole("link", { name: "生态缸", exact: true }).click();

test("A RULE-008/017 AC-023 preserves damaged plant, slot and records when extending", async ({ page }) => {
  await page.goto("/");
  await createTask(page, "受损作业", "2026-12-03");
  await advance(page, "已写标题");
  await nextDay(page);
  await postpone(page);
  const plant = slot(page, "受损作业");
  const id = await plant.getAttribute("id");
  await change(page, "2026-12-05", "延期 2 天。调整后剩余 4 个日历日（含截止当天）。");
  await expect(plant).toHaveAttribute("id", id!);
  await expect(plant).toHaveAccessibleName("受损作业，幼苗 · 轻度衰败");
  await expect(page.locator(".subnote")).toHaveText("今天暂记为推迟。");
  await expect(page.getByText("原始截止日期 2026 年 12 月 3 日 · 已改期 1 次")).toBeVisible();
  await buttons(page, "今天先推迟").click();
  await expect(page.getByText("今天剩 4 天")).toBeVisible();
});

test("B/C RULE-017 AC-025/026 preserves cancellation and rejects invalid or unchanged inputs", async ({ page }) => {
  await page.goto("/");
  await createTask(page, "三次改期");
  let form = await openDeadline(page);
  const date = form.getByLabel("新截止日期");
  await date.evaluate((input: HTMLInputElement) => { input.value = "2026-02-30"; });
  await form.getByRole("button", { name: "保存截止日期" }).click();
  await expect(form.getByRole("alert")).toHaveText("请选择有效的截止日期。");
  await date.fill("2026-11-30");
  await form.getByRole("button", { name: "保存截止日期" }).click();
  await expect(form.getByRole("alert")).toHaveText("请选择模拟今天或之后的日期。");
  await date.fill("2026-12-10");
  await form.getByRole("button", { name: "保存截止日期" }).click();
  await expect(form.getByRole("alert")).toHaveText("截止日期没有变化。");
  await date.fill("2026-12-15");
  await form.getByRole("button", { name: "取消" }).click();
  await expect(page.locator(".detail-data")).toContainText("12 月 10 日");
  await change(page, "2026-12-13");
  await change(page, "2026-12-11", "提前 2 天。调整后剩余 11 个日历日（含截止当天）。");
  await change(page, "2026-12-10");
  await complete(page);
  await expect(buttons(page, "修改截止日期")).toHaveCount(0);
  await report(page);
  await expect(page.getByText("改期 3 次 · 累计延期 3 天 · 累计提前 3 天 · 净变更 0 天")).toBeVisible();
  await expect(page.getByText(/原始截止日期.*12 月 10 日.*有效截止日期.*12 月 10 日/)).toBeVisible();
});

test("D/J RULE-016/018/021 AC-018/030 completes after recovery and isolates mixed task states", async ({ page }) => {
  await page.goto("/");
  await createTask(page, "完成后归档", "2026-12-05");
  await advance(page);
  await nextDay(page);
  await postpone(page);
  await createTask(page, "另一株受损", "2026-12-05");
  await postpone(page);
  await createTask(page, "短任务", "2026-12-02");
  await createTask(page, "继续生长", "2026-12-06");
  await advance(page);
  await nextDay(page);
  await expect(slot(page, "短任务")).toHaveAccessibleName("短任务，枯萎");
  await buttons(page, "返回生态缸").click();
  await slot(page, "完成后归档").click();
  await advance(page);
  await expect(slot(page, "完成后归档")).toHaveAccessibleName("完成后归档，幼苗");
  await complete(page);
  await expect(heading(page, "原计划内完成")).toBeVisible();
  await expect(page.getByRole("img", { name: /盛开/ })).toBeVisible();
  await expect(slot(page, "完成后归档")).toBeDisabled();
  await buttons(page, "查看植物图鉴").click();
  await expect(page.getByText("已具备图鉴收录资格。")).toBeVisible();
  await page.getByRole("link", { name: "查看行为报告" }).click();
  await expect(page.getByText("推进类日 2 · 主动推迟日 1")).toBeVisible();
  await home(page);
  await expect(slot(page, "短任务")).toHaveCount(0);
  await expect(slot(page, "完成后归档")).toHaveCount(0);
  await expect(slot(page, "另一株受损")).toHaveAccessibleName("另一株受损，种子 · 轻度衰败");
  await slot(page, "继续生长").click();
  await advance(page);
  await expect(slot(page, "继续生长")).toHaveAccessibleName("继续生长，成长");
});

test("E RULE-008/018/021 AC-027/028 extends on original cutoff and completes after it", async ({ page }) => {
  await page.goto("/");
  await createTask(page, "改期后交付", "2026-12-01");
  await change(page, "2026-12-02");
  await postpone(page);
  await nextDay(page);
  await expect(slot(page, "改期后交付")).toHaveAccessibleName("改期后交付，种子 · 轻度衰败");
  await complete(page);
  await expect(heading(page, "延期后完成")).toBeVisible();
  await expect(page.getByRole("img", { name: /盛开/ })).toBeVisible();
  await buttons(page, "查看植物图鉴").click();
  await expect(page).toHaveURL(/#collection\?task=/);
  await expect(page.getByText("已具备图鉴收录资格。")).toBeVisible();
  await expect(page.getByText(/原始截止日期.*12 月 1 日.*有效截止日期.*12 月 2 日/)).toBeVisible();
  await page.getByRole("link", { name: "查看行为报告" }).click();
  await expect(page.getByText("改期 1 次 · 累计延期 1 天 · 累计提前 0 天 · 净变更 1 天")).toBeVisible();
  await expect(page.getByText("推进类日 1 · 主动推迟日 1")).toBeVisible();
});

test("F/G RULE-016/019/024 AC-017/021/024/054 allows direct completion on a shortened cutoff", async ({ page }) => {
  await page.goto("/");
  await createTask(page, "直接交付");
  await change(page, "2026-12-01", "提前 9 天。调整后剩余 1 个日历日（含截止当天）。");
  await buttons(page, "标记完成").click();
  await expect(slot(page, "直接交付")).toHaveAccessibleName("直接交付，种子");
  await page.getByRole("dialog").getByRole("button", { name: "取消" }).click();
  await complete(page);
  await expect(slot(page, "直接交付")).toHaveAccessibleName("直接交付，盛开");
  await expect(page.getByText("提前改期后按时完成")).toBeVisible();
  await report(page);
  await expect(page.getByText("推进类日 1 · 主动推迟日 0")).toBeVisible();
  await expect(page.getByText("首次实际推进日期 未单独记录")).toBeVisible();
  await expect(page.getByText(/结束日期.*已归档/)).toBeVisible();
});

test("H/I RULE-010/011/020 AC-034/036 archives one ordered expiry batch and reuses released slots", async ({ page }) => {
  await page.goto("/");
  await createTask(page, "第一株", "2026-12-01");
  await createTask(page, "第二株", "2026-12-01");
  await createTask(page, "留在缸里", "2026-12-02");
  await nextDay(page);
  const order = page.getByRole("list", { name: "批次任务" });
  await expect(heading(page, "2 株植物已结束")).toBeVisible();
  await expect(order.getByRole("button")).toHaveText(["第一株 · 枯萎", "第二株 · 枯萎"]);
  await expect(page.getByRole("img", { name: /枯萎/ })).toBeVisible();
  await expect(page.getByText(/第一株.*12 月 2 日/)).toBeVisible();
  await order.getByRole("button", { name: "第二株 · 枯萎" }).click();
  await expect(page.getByRole("img", { name: /枯萎/ })).toBeVisible();
  await expect(page.getByText(/第二株.*12 月 2 日/)).toBeVisible();
  await expect(buttons(page, "查看植物图鉴")).toHaveCount(0);
  await report(page);
  await expect(heading(page, "第二株")).toBeVisible();
  await expect(page.getByText("当前任务未收录图鉴。")).toBeVisible();
  await expect(page.getByText("推进类日 0 · 主动推迟日 0")).toBeVisible();
  await page.getByRole("link", { name: "返回生态缸", exact: true }).click();
  await expect(page.locator(".slot")).toHaveCount(1);
  await expect(slot(page, "留在缸里").locator("..")).toHaveAttribute("data-slot", "3");
  await createTask(page, "补种");
  await expect(slot(page, "补种").locator("..")).toHaveAttribute("data-slot", "1");
  await page.goBack();
  await expect(page.getByText(/结束日期.*已归档/)).toBeVisible();
  await home(page);
  await expect(page.locator(".slot")).toHaveCount(2);
  await slot(page, "留在缸里").click();
  await complete(page);
  await expect(heading(page, "原计划内完成")).toBeVisible();
  await buttons(page, "返回生态缸").click();
  await expect(page.locator(".slot")).toHaveCount(1);
});

test("I/K RULE-010/020 AC-034/050 returns from feedback once and handles browser back", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation").getByRole("link", { name: "植物图鉴" }).click();
  await home(page);
  await createTask(page, "历史返回");
  await complete(page);
  await page.goBack();
  await expect(page.locator("[data-task-detail]").getByRole("heading", { name: "历史返回", exact: true })).toBeVisible();
  await expect(page.getByText(/结束日期.*已归档/)).toBeVisible();
  await home(page);
  await expect(slot(page, "历史返回")).toHaveCount(0);
  await createTask(page, "新的完成");
  await complete(page);
  await buttons(page, "返回生态缸").click();
  await expect(slot(page, "新的完成")).toHaveCount(0);
  await expect(buttons(page, "返回生态缸")).toHaveCount(0);
  await nextDay(page);
  await expect(page.locator(".sim time")).toHaveText("2026 年 12 月 2 日");
});
