import { useState } from "react";
import { INITIAL_DATE } from "../../domain/date";
import { useSession } from "../../state/SessionProvider";
import { errorText } from "../terrarium/terrariumCopy";
import { Button } from "./Controls";
import { ResetDialog } from "./ResetDialog";

export function DemoTools() {
  const { facts, dispatch, writing } = useSession();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function loadExample() {
    setError(null);
    const result = await dispatch({
      type: "load-example", title: "提交阅读笔记", deadline: "2026-12-03", expected: facts.clock,
    });
    if (result.status === "rejected") setError(errorText(result.error));
  }
  async function reset() {
    setError(null);
    const result = await dispatch({ type: "reset", confirmed: true, expected: facts.clock });
    if (result.status === "rejected") setError(errorText(result.error));
    else {
      history.replaceState(null, "", "#terrarium");
      window.location.reload();
    }
  }
  return <details className="paper demo-tools">
    <summary>演示辅助</summary>
    <p className="small">记录只保存在当前浏览器的此网站中，刷新可恢复。记录不会同步到其他设备，清除网站数据会移除记录。</p>
    <div className="row">
      {facts.clock.simulatedDate === INITIAL_DATE && facts.tasks.length === 0 &&
        <Button disabled={writing} onClick={loadExample}>加载示例任务</Button>}
      <Button tone="ghost" disabled={writing} onClick={() => { setError(null); setConfirm(true); }}>重置本地数据</Button>
    </div>
    {error && !confirm && <p role="alert">{error}</p>}
    {confirm && <ResetDialog busy={writing} error={error} onConfirm={reset}
      onCancel={() => { setConfirm(false); setError(null); }} />}
  </details>;
}

