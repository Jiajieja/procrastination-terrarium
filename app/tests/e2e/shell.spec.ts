import { expect, test } from "@playwright/test";
import { ROOT_POINT } from "../../src/components/plants/PlantRenderer";
import { advance, createTask, nextDay, postpone, slot } from "./terrarium-actions";

test("navigation works with direct links and browser history", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "生态缸", exact: true })).toBeVisible();
  const nav = page.getByRole("navigation");
  await nav.getByRole("link", { name: "植物图鉴" }).click();
  await expect(page.getByRole("heading", { name: "植物图鉴", exact: true })).toBeVisible();
  await nav.getByRole("link", { name: "拖延成本报告" }).click();
  await expect(page.getByRole("heading", { name: "拖延成本报告", exact: true })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#collection$/);
  await page.reload();
  await expect(page.getByRole("heading", { name: "植物图鉴", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
  expect(errors).toEqual([]);
});

test("terrarium renders selectable SVGs and keeps the same plant roots across previews (RULE-003/011/015)", async ({ page }) => {
  await page.goto("/");
  await createTask(page, "读书计划");
  await postpone(page);
  await nextDay(page);
  await postpone(page);
  await nextDay(page);
  await advance(page);
  await nextDay(page);
  for (const title of ["课程报告", "整理照片", "整理笔记"]) await createTask(page, title);

  const slots = page.locator(".slot");
  await expect(slots).toHaveCount(4);
  const svg = slots.locator(".plant");
  await expect(svg).toHaveCount(4);
  const coordinates = () => svg.evaluateAll((elements, root) => elements.map(element => {
    const matrix = (element as SVGSVGElement).getScreenCTM()!;
    const point = new DOMPoint(root.x, root.y).matrixTransform(matrix);
    const tank = element.closest(".tank")!.getBoundingClientRect();
    return [Math.round(point.x - tank.left), Math.round(point.y - tank.top)];
  }), ROOT_POINT);
  const base = await coordinates();
  await page.getByRole("button", { name: "今天先推迟" }).click();
  await expect(page.locator(".consequence-compare figure")).toHaveCount(2);
  await expect(page.getByText("预计变化尚未发生。")).toBeVisible();
  expect(await coordinates()).toEqual(base);
  await expect(page.getByRole("button", { name: "确认今天先推迟" })).toBeEnabled();

  await slot(page, "读书计划").focus();
  await page.keyboard.press("Enter");
  await expect(slot(page, "读书计划")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "今天先推迟" }).click();
  const images = await page.locator(".consequence-compare svg").evaluateAll(elements => elements.map(element => element.innerHTML));
  expect(images[0]).toEqual(images[1]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
});

test("form opens and closes without saving facts (RULE-011/023)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /放入任务/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("任务名称").fill("示例草稿");
  await expect(dialog.getByRole("button", { name: "放入生态缸" })).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.locator(".slot")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});
