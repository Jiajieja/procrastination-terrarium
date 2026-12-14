import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { initialFacts, type DomainCommand } from "../domain";
import { Button } from "../components/common/Controls";
import { ResetDialog } from "../components/common/ResetDialog";
import { createSnapshotStore, SNAPSHOT_KEY } from "../storage/SnapshotStore";
import { createSession, type SessionResult } from "./session";

const SessionContext = createContext<{
  session: ReturnType<typeof createSession>;
  dispatch: (command: DomainCommand) => Promise<SessionResult>;
  writing: boolean;
} | null>(null);

const store = createSnapshotStore(() => window.localStorage);
const withWriteLock = <T,>(action: () => T) => navigator.locks.request(SNAPSHOT_KEY, action);
const reload = () => window.location.reload();

export function SessionProvider({ children }: { children: ReactNode }) {
  const [boot] = useState(() => {
    const snapshot = store.read();
    const session = snapshot.status === "ready" ? createSession({
      nextId: () => crypto.randomUUID(), random: () => Math.random(),
    }, { ...snapshot, store }) : null;
    return { snapshot, session };
  });
  const { snapshot, session } = boot;
  const [changed, setChanged] = useState(false);
  const [writing, setWriting] = useState(false);
  const writingRef = useRef(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetError, setResetError] = useState(false);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === SNAPSHOT_KEY || event.key === null) setChanged(true);
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  async function dispatch(command: DomainCommand): Promise<SessionResult> {
    const facts = session!.getSnapshot();
    if (changed) return { status: "rejected", facts, error: "storage-changed" };
    if (writingRef.current) return { status: "rejected", facts, error: "stale-command" };
    writingRef.current = true;
    setWriting(true);
    try {
      const result = await withWriteLock(() => session!.dispatch(command));
      if (result.status === "rejected" && result.error === "storage-changed") setChanged(true);
      return result;
    } catch {
      return { status: "rejected", facts, error: "storage-failed" };
    } finally {
      writingRef.current = false;
      setWriting(false);
    }
  }

  async function resetInvalid() {
    if (!("token" in snapshot) || writingRef.current || changed) return;
    writingRef.current = true;
    setWriting(true);
    try {
      const result = await withWriteLock(() => store.commit(initialFacts(1), snapshot.token));
      if ("token" in result) reload();
      else {
        setResetError(true);
        if (result.error === "storage-changed") setChanged(true);
      }
    } catch { setResetError(true); }
    finally { writingRef.current = false; setWriting(false); }
  }

  const unavailable = snapshot.status === "unavailable" || !navigator.locks;
  if (!session || unavailable || changed) return <main className="wrap">
    <section className="paper history">
      <h1>本地记录</h1>
      <p role="alert">{changed ? "本地记录已在另一个标签页更新。请重新加载后继续。"
        : unavailable ? "当前无法使用本地存储。请打开浏览器的网站存储权限，并使用 HTTPS 或本机地址重试。"
        : snapshot.status === "incompatible" ? "本地记录版本不兼容，原记录仍保留。"
        : "无法读取本地记录，原记录仍保留。"}</p>
      <div className="row"><Button onClick={reload}>重新加载</Button>
        {!unavailable && !changed && !session && <Button onClick={() => setConfirmReset(true)}>重置本地数据</Button>}</div>
      {confirmReset && <ResetDialog busy={writing} error={resetError ? "重置未保存。请重试或重新加载。" : null}
        onCancel={() => { setConfirmReset(false); setResetError(false); }} onConfirm={resetInvalid} />}
    </section>
  </main>;

  return <SessionContext.Provider value={{ session, dispatch, writing }}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error("SessionProvider is required");
  return { facts: useSyncExternalStore(context.session.subscribe, context.session.getSnapshot), dispatch: context.dispatch, writing: context.writing };
}

