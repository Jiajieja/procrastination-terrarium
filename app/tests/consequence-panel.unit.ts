import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { ConsequencePanel } from "../src/components/terrarium/PlantSelection";
import { initialFacts, previewPostpone } from "../src/domain";
import { add } from "./domain-fixtures";

it("RULE-009/015/022 AC-049 renders the real one-day window and a separate predicted seed", () => {
  const preview = previewPostpone(add(initialFacts(), "2026-12-01"), "a")!;
  const html = renderToStaticMarkup(createElement(ConsequencePanel, {
    taskTitle: "课业", preview, onAdvance() {}, onClose() {}, onConfirm() {},
  }));
  expect(html).toContain("今天剩 1 天");
  expect(html).toContain("明天剩 0 天");
  expect(html).toContain("种子 · 轻度衰败");
  expect(html).toContain("预计变化尚未发生。");
  expect(html).not.toContain("12 月 8 日");
});
