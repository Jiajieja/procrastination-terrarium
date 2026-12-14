import { expect, type Page } from "@playwright/test";

export const slot = (page: Page, title: string) =>
  page.getByRole("button", { name: new RegExp(`^${title}，`) });
export const notice = (page: Page) => page.getByRole("status");

export async function createTask(page: Page, title: string, deadline = "2026-12-10") {
  await page.getByRole("button", { name: /放入任务/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("任务名称").fill(title);
  await dialog.getByLabel("截止日期").fill(deadline);
  await dialog.getByRole("button", { name: "放入生态缸" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(slot(page, title).and(page.locator('[aria-pressed="true"]'))).toHaveCount(1);
}

export async function advance(page: Page, note = "写完了开头两段") {
  await page.getByRole("button", { name: "今天做一点", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("今天已经做了什么？").fill(note);
  await dialog.getByRole("button", { name: "记录这一步" }).click();
  await expect(dialog).toHaveCount(0);
}

export async function nextDay(page: Page) {
  const date = page.locator(".sim time");
  const before = await date.innerText();
  await page.getByRole("button", { name: "推进到明天" }).click();
  await expect(date).not.toHaveText(before);
}

export async function postpone(page: Page) {
  await page.getByRole("button", { name: "今天先推迟", exact: true }).click();
  await page.getByRole("button", { name: "确认今天先推迟" }).click();
  await expect(page.getByRole("button", { name: "确认今天先推迟" })).toHaveCount(0);
}

export async function pause(page: Page) {
  await page.getByRole("button", { name: "休息或暂时受阻" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "确认暂停" }).click();
}
