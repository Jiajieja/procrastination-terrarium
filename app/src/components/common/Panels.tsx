import { useLayoutEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "./Controls";

export function Drawer({ title, subtitle, onClose, children }: {
  title: string; subtitle?: string; onClose?: () => void; children: ReactNode;
}) {
  const titleId = useId();
  return <aside className="panel" aria-labelledby={titleId}>
    <div className="panel-head">
      <div>{subtitle && <p className="small">{subtitle}</p>}<h2 id={titleId} tabIndex={-1}>{title}</h2></div>
      {onClose && <Button tone="ghost" className="close" onClick={onClose} aria-label="关闭详情">×</Button>}
    </div>
    {children}
  </aside>;
}

export function Modal({ title, onClose, children, className = "" }: {
  title: string; onClose: () => void; children: ReactNode; className?: string;
}) {
  const titleId = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const opener = document.activeElement;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-initial-focus]")?.focus();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);

  return <dialog ref={ref} className={`paper app-modal ${className}`} aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="panel-head">
      <h2 id={titleId}>{title}</h2>
      <Button tone="ghost" className="close" onClick={onClose} aria-label="关闭弹窗">×</Button>
    </div>
    {children}
  </dialog>;
}
