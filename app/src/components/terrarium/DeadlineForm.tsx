import { useState } from "react";
import { previewDeadlineChange, type CalendarDate, type reportForTask } from "../../domain";
import { Button, Field } from "../common/Controls";
import { Modal } from "../common/Panels";
import { errorText, fullDate } from "./terrariumCopy";

export function DeadlineForm({ busy, day, report, onClose, onSubmit }: {
  busy: boolean;
  day: CalendarDate;
  report: NonNullable<ReturnType<typeof reportForTask>>;
  onClose: () => void;
  onSubmit: (deadline: string) => Promise<string | null>;
}) {
  const [deadline, setDeadline] = useState("");
  const [error, setError] = useState<string | null>(null);
  const preview = deadline ? previewDeadlineChange(day, report.effectiveDeadline, deadline) : null;

  return <Modal title="修改截止日期" onClose={onClose}>
    <p>{report.title}</p>
    <dl className="detail-data">
      <div><dt>原始截止日期</dt><dd>{fullDate(report.originalDeadline)}</dd></div>
      <div><dt>当前有效截止日期</dt><dd>{fullDate(report.effectiveDeadline)}</dd></div>
      <div><dt>当前模拟日期</dt><dd>{fullDate(day)}</dd></div>
    </dl>
    <form className="form-fields" noValidate onSubmit={async event => {
      event.preventDefault();
      if (!busy) setError(await onSubmit(deadline));
    }}>
      <Field label="新截止日期" name="deadline" type="date" min={day} value={deadline} required data-initial-focus
        onChange={event => { setDeadline(event.target.value); setError(null); }} />
      <p className="subnote" aria-live="polite">
        {preview?.status === "available"
          ? `${preview.deltaDays > 0 ? "延期" : "提前"} ${Math.abs(preview.deltaDays)} 天。调整后剩余 ${preview.remainingDays} 个日历日（含截止当天）。`
          : preview?.status === "rejected" ? errorText(preview.error)
          : preview?.status === "unchanged" ? "截止日期没有变化。" : "选择新日期后可预览调整。"}
      </p>
      <p className="small">改期会保留已有行为记录、植物成长阶段和受损状态。</p>
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="row"><Button type="submit" disabled={busy} tone="primary">保存截止日期</Button>
        <Button tone="ghost" onClick={onClose}>取消</Button></div>
    </form>
  </Modal>;
}
