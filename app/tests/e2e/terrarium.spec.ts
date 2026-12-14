import { expect, test } from "@playwright/test";
import { advance, createTask, nextDay, notice, pause, postpone, slot } from "./terrarium-actions";

test("RULE-001/005/011 AC-001/003 plants a seed and selects each real task", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "缸里还没有植物" })).toBeVisible();
  await expect(page.locator(".slot")).toHaveCount(0);
  await createTask(page, "课程报告", "2026-12-10");
  await expect(slot(page, "课程报告")).toHaveAccessibleName("课程报告，种子");
  const species = await page.locator(".task-region .panel-head p").innerText();
  await createTask(page, "提交阅读笔记");
  await slot(page, "课程报告").click();
  await expect(page.getByRole("heading", { name: "课程报告", exact: true })).toBeVisible();
  await expect(page.locator(".task-region .panel-head p")).toHaveText(species);
  await expect(page.locator(".detail-data")).toContainText("10 个日历日");
  await page.keyboard.press("Escape");
  await expect(slot(page, "课程报告")).toBeFocused();
  await expect(slot(page, "课程报告")).toHaveAttribute("aria-pressed", "false");
});

test("RULE-011/017/023 AC-002 shows create errors without losing the input or planting anything", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "放入任务" }).click();
  const dialog = page.getByRole("dialog");
  const submit = dialog.getByRole("button", { name: "放入生态缸" });
  const title = dialog.getByLabel("任务名称");
  const date = dialog.getByLabel("截止日期");
  await expect(date).toHaveValue("");
  await title.fill("   ");
  await submit.click();
  await expect(dialog.getByRole("alert")).toHaveText("请填写任务名称。");
  await expect(title).toHaveValue("   ");
  await title.fill("课堂练习");
  await submit.click();
  await expect(dialog.getByRole("alert")).toHaveText("请选择有效的截止日期。");
  await date.evaluate((node: HTMLInputElement) => { node.value = "2026-02-30"; });
  await expect(date).toHaveValue("");
  await submit.click();
  await expect(dialog.getByRole("alert")).toHaveText("请选择有效的截止日期。");
  await date.fill("2026-11-30");
  await submit.click();
  await expect(dialog.getByRole("alert")).toHaveText("请选择模拟今天或之后的日期。");
  await expect(date).toHaveValue("2026-11-30");
  await expect(page.locator(".slot")).toHaveCount(0);
  await date.fill("2026-12-02");
  await submit.dblclick();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator(".slot")).toHaveCount(1);
});

test("RULE-003/013/014 AC-006/007/010/020 sprouts and matures only on distinct advances", async ({ page }) => {
  await page.goto("/");
  await createTask(page, "绘图作业");
  await advance(page, "完成草图");
  await expect(notice(page)).toContainText("发芽");
  await advance(page, "重复登记");
  await expect(notice(page)).toHaveText("今天的推进已记录。");
  await expect(page.locator(".subnote")).toContainText("完成草图");
  await expect(slot(page, "绘图作业")).toHaveAccessibleName("绘图作业，幼苗");
  await expect(page.getByRole("button", { name: "今天先推迟" })).toBeDisabled();
  for (const expected of ["成长", "成熟", "成熟"]) {
    await nextDay(page);
    await advance(page);
    await expect(slot(page, "绘图作业")).toHaveAccessibleName(`绘图作业，${expected}`);
  }
  await expect(notice(page)).toContainText("植物保持成熟");
});

test("RULE-002/009/013/022 AC-049 previews 3→2 days, cancels without a record, then writes only on confirmation", async ({ page }) => {
  await page.goto("/");
  await createTask(page, "短期报告", "2026-12-10");
  await advance(page);
  for (let day = 1; day < 8; day++) await nextDay(page);
  const date = await page.locator(".sim time").innerText();
  await page.getByRole("button", { name: "今天先推迟" }).click();
  const previews = page.locator(".consequence-compare figcaption");
  await expect(previews.nth(0)).toContainText("幼苗 · 健康");
  await expect(previews.nth(1)).toContainText("幼苗 · 轻度衰败");
  await expect(page.getByText("今天剩 3 天")).toBeVisible();
  await expect(page.getByText("明天剩 2 天")).toBeVisible();
  await expect(slot(page, "短期报告")).toHaveAccessibleName("短期报告，幼苗");
  await page.getByRole("button", { name: "记录今天做的一点" }).click();
  await expect(page.getByRole("dialog").getByLabel("今天已经做了什么？")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "取消", exact: true }).click();
  await expect(page.locator(".subnote")).toHaveText("今天尚未记录");
  await postpone(page);
  await expect(slot(page, "短期报告")).toHaveAccessibleName("短期报告，幼苗 · 轻度衰败");
  await expect(page.locator(".sim time")).toHaveText(date);
  await postpone(page);
  await expect(notice(page)).toHaveText("今天已暂记为推迟。");
  await expect(slot(page, "短期报告")).toHaveAccessibleName("短期报告，幼苗 · 轻度衰败");
  await advance(page);
  await expect(notice(page)).toContainText("暂记的受损已撤回");
  await expect(notice(page)).not.toContainText("恢复了一级");
  await expect(slot(page, "短期报告")).toHaveAccessibleName("短期报告，成长");
});

test("RULE-004/013/015 AC-011/012 replaces the same day's pause and postponement both ways", async ({ page }) => {
  await page.goto("/");
  await createTask(page, "修改简历");
  const date = await page.locator(".sim time").innerText();
  await postpone(page);
  await pause(page);
  await expect(notice(page)).toContainText("今天暂记的受损已撤回");
  await expect(slot(page, "修改简历")).toHaveAccessibleName("修改简历，种子");
  await expect(page.locator(".subnote")).toHaveText("今天已暂记为暂停。");
  await expect(page.locator(".detail-data")).toContainText("2026 年 12 月 10 日");
  await postpone(page);
  await expect(slot(page, "修改简历")).toHaveAccessibleName("修改简历，种子 · 轻度衰败");
  await pause(page);
  await advance(page);
  await expect(slot(page, "修改简历")).toHaveAccessibleName("修改简历，幼苗");
  await expect(page.getByRole("button", { name: "休息或暂时受阻" })).toBeDisabled();
  await expect(page.locator(".sim time")).toHaveText(date);
});

test("RULE-006/014/015 AC-009/014/015 sprouts a damaged seed and only recovers on later days", async ({ page }) => {
  await page.goto("/");
  await createTask(page, "读完资料");
  await postpone(page);
  await nextDay(page);
  await page.getByRole("button", { name: "今天先推迟" }).click();
  await expect(page.locator(".predicted")).toContainText("种子 · 重度衰败");
  await page.getByRole("button", { name: "确认今天先推迟" }).click();
  await nextDay(page);
  await postpone(page);
  await expect(notice(page)).toContainText("保持重度衰败");
  await nextDay(page);
  await advance(page);
  await expect(notice(page)).toContainText("叶芽还带着先前的受损");
  await expect(slot(page, "读完资料")).toHaveAccessibleName("读完资料，幼苗 · 重度衰败");
  await nextDay(page);
  await advance(page);
  await expect(notice(page)).toContainText("植物恢复了一级");
  await expect(slot(page, "读完资料")).toHaveAccessibleName("读完资料，幼苗 · 轻度衰败");
});

test("RULE-016/019/020 AC-021/034 uses cutoff day zero tomorrow, then archives the pending batch on navigation", async ({ page }) => {
  await page.goto("/");
  await createTask(page, "当日练习", "2026-12-01");
  await createTask(page, "当日作业", "2026-12-01");
  await page.getByRole("button", { name: "今天先推迟" }).click();
  await expect(page.getByText("今天剩 1 天")).toBeVisible();
  await expect(page.getByText("明天剩 0 天")).toBeVisible();
  await page.getByRole("button", { name: "确认今天先推迟" }).click();
  await nextDay(page);
  await expect(page.getByRole("heading", { name: "2 株植物已结束" })).toBeVisible();
  await expect(page.locator(".ended-tasks li")).toHaveText(["当日练习 · 枯萎", "当日作业 · 枯萎"]);
  await expect(slot(page, "当日作业")).toBeDisabled();
  await expect(page.getByRole("button", { name: "推进到明天" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "推进到明天" })).toHaveAccessibleDescription(
    "有结束反馈待处理。请返回生态缸或从反馈前往图鉴、报告，归档后可继续换日。",
  );
  await page.getByRole("link", { name: "植物图鉴", exact: true }).click();
  await page.getByRole("link", { name: "生态缸", exact: true }).click();
  await expect(page.getByRole("heading", { name: "2 株植物已结束" })).toHaveCount(0);
  await expect(page.locator(".slot")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "推进到明天" })).toBeEnabled();
});

test("RULE-001/011/023 AC-003/005 expands the same terrarium and preserves session facts across pages", async ({ page }) => {
  await page.goto("/");
  await createTask(page, "任务一");
  await advance(page, "完成了首段");
  const offset = () => slot(page, "任务一").evaluate(element => {
    const bounds = element.getBoundingClientRect();
    const bed = element.closest(".tank-bed")!.getBoundingClientRect();
    return [bounds.x - bed.x, bounds.y - bed.y];
  });
  const baseline = await offset();
  for (const title of ["任务二", "任务三", "任务四", "任务五", "任务六"]) await createTask(page, title);
  await expect(page.getByRole("region", { name: "共享生态缸" })).toHaveCount(1);
  await expect(page.locator(".slot")).toHaveCount(6);
  expect(await offset()).toEqual(baseline);
  await slot(page, "任务五").click();
  await expect(page.getByRole("heading", { name: "任务五", exact: true })).toBeVisible();
  await advance(page, "列了提纲");
  await expect(slot(page, "任务五")).toHaveAccessibleName("任务五，幼苗");
  await page.getByRole("navigation").getByRole("link", { name: "拖延成本报告" }).click();
  await expect(page.getByRole("region", { name: "任务历史" }).getByRole("list").getByRole("link")).toHaveCount(6);
  await page.getByRole("navigation").getByRole("link", { name: "生态缸" }).click();
  await expect(page.locator(".slot")).toHaveCount(6);
  await slot(page, "任务一").click();
  await expect(page.locator(".subnote")).toContainText("完成了首段");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
});
