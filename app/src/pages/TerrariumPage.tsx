import { useEffect, useRef, useState } from "react";
import { Button } from "../components/common/Controls";
import { PageIntro, SimulationPanel } from "../components/common/Layout";
import { Modal } from "../components/common/Panels";
import { ConsequencePanel, PlantSelection } from "../components/terrarium/PlantSelection";
import { DeadlineForm } from "../components/terrarium/DeadlineForm";
import { EndingFeedback } from "../components/terrarium/EndingFeedback";
import { TaskForm } from "../components/terrarium/TaskForm";
import { QuickExperience, Welcome, type Guide } from "../components/terrarium/QuickExperience";
import { Terrarium } from "../components/terrarium/Terrarium";
import { actionFeedback, errorText, fullDate } from "../components/terrarium/terrariumCopy";
import { pendingFeedback, previewPostpone, reportForTask, terrariumPlants, type TaskId } from "../domain";
import { useSession } from "../state/SessionProvider";

type Action = { type: "advance"; note: string } | { type: "postpone"; confirmed: true } | { type: "pause" };

export function TerrariumPage({ onLeaveFeedback, archiveError, guide, onGuide }: {
  onLeaveFeedback: (destination?: string) => Promise<boolean>; archiveError: boolean;
  guide: Guide | null; onGuide: (guide: Guide | null) => void;
}) {
  const { facts, dispatch, writing } = useSession();
  const [selected, select] = useState<TaskId | null>(null);
  const [previewOpen, showPreview] = useState(false);
  const [form, showForm] = useState<"create" | "advance" | "pause" | "deadline" | "complete" | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pulse, setPulse] = useState<{ id: TaskId; revision: number } | null>(null);
  const region = useRef<HTMLDivElement>(null);

  const plants = terrariumPlants(facts);
  const batch = pendingFeedback(facts);
  const active = batch ? undefined : plants.find(plant => plant.id === selected && !plant.outcome);
  const report = active ? reportForTask(facts, active.id) : null;
  const preview = active ? previewPostpone(facts, active.id) : null;
  const day = facts.clock.simulatedDate;
  const nextDayBlockedReason = batch
    ? "有结束反馈待处理。请返回生态缸或从反馈前往图鉴、报告，归档后可继续换日。"
    : form ? "关闭当前表单后可以推进模拟日期。" : writing ? "正在保存…" : undefined;

  useEffect(() => {
    if (!active && selected) {
      select(null);
      showPreview(false);
      showForm(null);
    }
  }, [active?.id, selected]);

  useEffect(() => {
    if (!active && !batch) return;
    const panel = region.current;
    if (active) document.getElementById(`plant-${active.id}`)?.scrollIntoView({ block: "nearest" });
    panel?.querySelector("h2")?.focus({ preventScroll: true });
    if (matchMedia("(max-width: 760px)").matches) {
      panel?.scrollIntoView({ block: "start" });
    }
  }, [active?.id, batch?.batchId, previewOpen]);

  function closeSelection() {
    select(null);
    showPreview(false);
    setError(null);
    const slot = active && document.getElementById(`plant-${active.id}`);
    if (slot) slot.focus();
  }

  async function createTask(title: string, deadline: string) {
    const result = await dispatch({ type: "create", title, deadline, expected: facts.clock });
    if (result.status === "rejected") return errorText(result.error);
    if (result.status === "applied" && result.taskId) {
      select(result.taskId);
      if (guide && !guide.taskId) onGuide({ taskId: result.taskId });
      setPulse({ id: result.taskId, revision: result.facts.clock.revision });
      setNotice(`种子已种下。${title.trim()}的截止日期是${fullDate(result.facts.tasks.at(-1)!.originalDeadline)}。`);
    }
    showPreview(false);
    setError(null);
    showForm(null);
    return null;
  }

  async function recordAction(action: Action) {
    if (!active) return errorText("task-not-found");
    const result = await dispatch({ ...action, taskId: active.id, expected: facts.clock });
    if (result.status === "rejected") return errorText(result.error);
    if (result.status === "unchanged") {
      setNotice({ advance: "今天的推进已记录。", postpone: "今天已暂记为推迟。", pause: "今天已暂记为暂停。" }[action.type]);
    } else {
      const updated = reportForTask(result.facts, active.id)!;
      const currentDay = updated.history.at(-1);
      const previousDay = report?.history.at(-1);
      const effect = currentDay?.kind === "day" ? currentDay.effect : "unchanged";
      const withdrew = action.type !== "postpone" && previousDay?.kind === "day" && previousDay.classification === "postpone";
      setNotice(actionFeedback(action.type, updated.appearance, effect, withdrew));
      if (active.stage !== updated.appearance.stage || active.damage !== updated.appearance.damage) {
        setPulse({ id: active.id, revision: result.facts.clock.revision });
      }
    }
    setError(null);
    showForm(null);
    showPreview(false);
    return null;
  }

  async function nextDay() {
    const result = await dispatch({ type: "next-day", expected: facts.clock });
    if (result.status === "rejected") { setError(errorText(result.error)); return; }
    showPreview(false);
    showForm(null);
    setError(null);
    setNotice(`模拟日期已推进至${fullDate(result.facts.clock.simulatedDate)}。`);
  }

  function selectPlant(id: TaskId) {
    select(id);
    showPreview(false);
    setError(null);
  }

  async function changeDeadline(deadline: string) {
    if (!active) return errorText("task-not-found");
    const result = await dispatch({ type: "change-deadline", taskId: active.id, deadline, expected: facts.clock });
    if (result.status === "rejected") return errorText(result.error);
    if (result.status === "unchanged") return "截止日期没有变化。";
    showForm(null);
    setNotice("截止日期已更新。植物状态和已有行为记录均已保留。");
    return null;
  }

  async function complete() {
    if (!active) { setError(errorText("task-not-found")); return; }
    const result = await dispatch({ type: "complete", taskId: active.id, confirmed: true, expected: facts.clock });
    if (result.status === "rejected") { setError(errorText(result.error)); return; }
    setError(null);
    setNotice("");
    showForm(null);
    select(null);
  }

  function startGuide() {
    onGuide({ taskId: active?.id ?? plants.find(plant => !plant.outcome)?.id ?? null });
  }

  function focusGuide() {
    document.getElementById("quick-title")?.focus();
  }

  return <>
    <PageIntro title="生态缸">
      <div className="top-actions">
        <SimulationPanel date={fullDate(day)} blockedReason={nextDayBlockedReason} onNext={nextDay} />
        {plants.length > 0 && <Button onClick={() => showForm("create")} disabled={!!batch}>＋ 放入任务</Button>}
      </div>
    </PageIntro>
    {!facts.tasks.length && !guide && <Welcome onStart={startGuide} onCreate={() => showForm("create")} />}
    {facts.tasks.length > 0 && !guide && !batch &&
      <Button tone="ghost" onClick={startGuide}>开始快速体验</Button>}
    {guide && <QuickExperience facts={facts} guide={guide} busy={writing}
      onClose={() => onGuide(null)} onAction={(action, id) => {
        if (action === "next-day") { if (!nextDayBlockedReason) void nextDay(); return; }
        if (id) selectPlant(id);
        if (action === "postpone") showPreview(true);
        else if (action !== "review") showForm(action);
      }} />}
    <p className="terrarium-notice" role="status">{notice}</p>
    {error && <p role="alert" className="form-error">{error}</p>}
    <div className={`workspace ${plants.length === 0 ? "empty" : ""}`}>
      <Terrarium plants={plants} selectedId={active?.id ?? null} onSelect={selectPlant} pulse={pulse} locked={!!batch}
        onCreate={() => showForm("create")} hasHistory={facts.tasks.length > 0} exampleTaskId={facts.exampleTaskId} />
      {(batch || (active && report && preview)) && <div ref={region} className="task-region"
        onClickCapture={event => {
          // A form can close on the first click and expose a different action under the pointer.
          if (event.detail > 1) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
        onKeyDown={event => {
          if (event.key !== "Escape" || form || batch) return;
          event.preventDefault();
          if (previewOpen) showPreview(false);
          else closeSelection();
        }}>
        {guide?.taskId && guide.taskId === active?.id && !previewOpen &&
          <Button tone="ghost" onClick={focusGuide}>查看当前体验步骤</Button>}
        {batch ? <EndingFeedback key={batch.batchId} facts={facts} batch={batch}
          onLeave={onLeaveFeedback} archiveError={archiveError} /> : previewOpen && active && preview ? <ConsequencePanel taskTitle={active.title} preview={preview}
          onClose={() => showPreview(false)} onAdvance={() => showForm("advance")}
          onConfirm={async () => setError(await recordAction({ type: "postpone", confirmed: true }))} />
          : report && preview && <PlantSelection report={report} preview={preview} onClose={closeSelection}
            onAdvance={() => showForm("advance")} onPause={() => showForm("pause")} onPreview={() => showPreview(true)}
            onDeadline={() => showForm("deadline")} onComplete={() => { setError(null); showForm("complete"); }} />}
      </div>}
    </div>
    {form === "create" && <TaskForm kind="create" busy={writing} date={day} onClose={() => showForm(null)} onSubmit={createTask} />}
    {form === "advance" && active && <TaskForm kind="advance" busy={writing} date={day} onClose={() => showForm(null)}
      onSubmit={note => recordAction({ type: "advance", note })} />}
    {form === "deadline" && report && <DeadlineForm busy={writing} day={day} report={report}
      onClose={() => showForm(null)} onSubmit={changeDeadline} />}
    {form === "complete" && active && <Modal title="标记完成" onClose={() => showForm(null)}>
      <p>确认已完成「{active.title}」？</p>
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="row">
        <Button tone="primary" disabled={writing} onClick={complete}>确认完成</Button>
        <Button tone="ghost" onClick={() => showForm(null)}>取消</Button>
      </div>
    </Modal>}
    {form === "pause" && active && <Modal title="休息或暂时受阻" onClose={() => showForm(null)}>
      <p>今天休息或暂时受阻？</p>
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="row"><Button tone="primary" onClick={async () => setError(await recordAction({ type: "pause" }))}>确认暂停</Button>
        <Button tone="ghost" onClick={() => showForm(null)}>取消</Button></div>
    </Modal>}
  </>;
}
