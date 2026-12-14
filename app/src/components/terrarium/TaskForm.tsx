import { useId, useState, type FormEvent } from "react";
import type { CalendarDate } from "../../domain";
import { Button, Field } from "../common/Controls";
import { Modal } from "../common/Panels";

type Props = { date: CalendarDate; busy: boolean; onClose: () => void } & (
  | { kind: "create"; onSubmit: (title: string, deadline: string) => Promise<string | null> }
  | { kind: "advance"; onSubmit: (note: string) => Promise<string | null> }
);

export function TaskForm(props: Props) {
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();
  const create = props.kind === "create";
  const errorProps = error ? { "aria-describedby": errorId } : {};

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (props.busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const failure = props.kind === "create"
      ? await props.onSubmit(String(values.get("title") ?? ""), String(values.get("deadline") ?? ""))
      : await props.onSubmit(String(values.get("note") ?? ""));
    setError(failure);
    if (failure) {
      const field = props.kind === "advance" ? "note" : failure.includes("名称") ? "title" : "deadline";
      (form.elements.namedItem(field) as HTMLElement | null)?.focus();
    }
  }

  return <Modal title={create ? "放入任务" : "今天做一点"} onClose={props.onClose}>
    <form className="form-fields" noValidate onSubmit={submit}>
      {create ? <>
        <Field name="title" label="任务名称" placeholder="例如：写完课程报告" required data-initial-focus {...errorProps} />
        <Field name="deadline" label="截止日期" type="date" min={props.date} required {...errorProps} />
      </> : <label>今天已经做了什么？
        <textarea name="note" placeholder="例如：写完了开头两段" required data-initial-focus {...errorProps} />
      </label>}
      {error && <p className="form-error" role="alert" id={errorId}>{error}</p>}
      <div className="row">
        <Button type="submit" disabled={props.busy} tone="primary">{create ? "放入生态缸" : "记录这一步"}</Button>
        <Button tone="ghost" onClick={props.onClose}>取消</Button>
      </div>
    </form>
  </Modal>;
}
