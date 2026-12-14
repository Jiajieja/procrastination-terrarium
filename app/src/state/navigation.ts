import { useSyncExternalStore } from "react";

export const navigation = [
  { id: "terrarium", label: "生态缸" },
  { id: "collection", label: "植物图鉴" },
  { id: "report", label: "拖延成本报告" },
] as const;

export type PageId = (typeof navigation)[number]["id"];

export function pageFromHash(hash: string): PageId {
  return navigation.find(({ id }) => hash.split("?")[0] === `#${id}`)?.id ?? "terrarium";
}

export const taskIdFromHash = (hash: string) => new URLSearchParams(hash.split("?")[1]).get("task");
export const taskHash = (page: Exclude<PageId, "terrarium">, id: string) => `#${page}?${new URLSearchParams({ task: id })}`;

function subscribe(listener: () => void) {
  addEventListener("hashchange", listener);
  return () => removeEventListener("hashchange", listener);
}

const readHash = () => location.hash;
export const useHash = () => useSyncExternalStore(subscribe, readHash);
