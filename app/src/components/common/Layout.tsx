import type { ReactNode } from "react";
import { navigation, type PageId } from "../../state/navigation";
import { Button } from "./Controls";

export function Layout({ page, children, onNavigate }: {
  page: PageId; children: ReactNode; onNavigate?: (destination: string) => void;
}) {
  function clickNavigation(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!onNavigate || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(event.currentTarget.hash);
  }
  return <>
    <a className="skip" href="#content" onClick={event => {
      event.preventDefault();
      document.getElementById("content")?.focus();
    }}>跳到主要内容</a>
    <header className="mast">
      <div className="wrap mast-inner">
        <a className="brand" href="#terrarium" onClick={clickNavigation}>
          <svg viewBox="0 0 42 42" aria-hidden="true">
            <rect x="1" y="1" width="40" height="40" rx="13" fill="#e4ebd8" />
            <path d="M9 27.5h24M13 27V18a8 8 0 0 1 16 0v9M21 27v-8m0 3c-4 0-6-2-6-5 4 0 6 2 6 5Zm0-2c4 0 6-2 6-5-4 0-6 2-6 5Z" stroke="#496745" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
          <span>拖延生态缸</span>
        </a>
        <nav aria-label="产品导航">
          {navigation.map(item => <a key={item.id} href={`#${item.id}`} onClick={clickNavigation}
            aria-current={item.id === page ? "page" : undefined}>{item.label}</a>)}
        </nav>
        <span className="prototype-label">MVP v1.0</span>
      </div>
    </header>
    <div className="wrap review-bar">
      <span>任务记录保存在此浏览器。</span>
    </div>
    <main className="wrap" id="content" tabIndex={-1}>{children}</main>
  </>;
}

export function PageIntro({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return <div className="topline">
    <div className="intro"><h1 tabIndex={-1}>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
    {children}
  </div>;
}

export function SimulationPanel({ date, blockedReason, onNext }: {
  date: string; blockedReason?: string; onNext: () => void;
}) {
  return <div className="sim" aria-label="模拟日期">
    <span><strong>Demo时间控制</strong> · 模拟日期 <time>{date}</time></span>
    <Button tone="ghost" disabled={!!blockedReason} onClick={onNext} aria-describedby="simulation-help">推进到明天</Button>
    <span id="simulation-help" className="simulation-help">
      {blockedReason ?? "推进会同时结算缸里所有正在进行的任务。"}
    </span>
    <span className="simulation-help simulation-explanation">无需等待现实时间。每次推进一个自然日；换日不等于主动推迟。</span>
  </div>;
}
