import { Button } from "./Controls";
import { Modal } from "./Panels";

export function ResetDialog({ busy, error, onCancel, onConfirm }: {
  busy: boolean; error: string | null; onCancel: () => void; onConfirm: () => void;
}) {
  return <Modal title="重置本地数据" onClose={() => { if (!busy) onCancel(); }}>
    <p>清除这个浏览器中的任务、图鉴和报告，并回到 2026 年 12 月 1 日？</p>
    {error && <p role="alert" className="form-error">{error}</p>}
    <div className="row">
      <Button tone="primary" disabled={busy} onClick={onConfirm}>清除并重置</Button>
      <Button tone="ghost" disabled={busy} onClick={onCancel}>取消</Button>
    </div>
  </Modal>;
}

