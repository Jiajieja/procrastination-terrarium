import { useEffect, useRef, useState } from "react";
import type { Guide } from "./components/terrarium/QuickExperience";
import { DemoTools } from "./components/common/DemoTools";
import { Layout } from "./components/common/Layout";
import { TerrariumPage } from "./pages/TerrariumPage";
import { CollectionPage } from "./pages/CollectionPage";
import { ReportPage } from "./pages/ReportPage";
import { pageFromHash, taskHash, taskIdFromHash, useHash } from "./state/navigation";
import { SessionProvider, useSession } from "./state/SessionProvider";
import { pendingFeedback } from "./domain";

export function App() {
  return <SessionProvider><SessionApp /></SessionProvider>;
}

function SessionApp() {
  const { facts, dispatch } = useSession();
  const hash = useHash();
  const requested = pageFromHash(hash);
  const taskId = taskIdFromHash(hash);
  const batch = pendingFeedback(facts);
  const page = batch ? "terrarium" : requested;
  const [guide, setGuide] = useState<Guide | null>(null);
  const [archiveError, setArchiveError] = useState(false);

  const restoring = useRef(!!batch);

  async function leaveFeedback(destination = "#terrarium") {
    if (!batch) return false;
    const result = await dispatch({ type: "archive-feedback", batchId: batch.batchId, expected: facts.clock });
    setArchiveError(result.status === "rejected");
    if (result.status === "rejected") return false;
    if (location.hash !== destination) location.hash = destination;
    return true;
  }

  function feedbackDestination(destination: string) {
    const target = pageFromHash(destination);
    if (target === "collection" && batch?.plants[0].outcome === "overdue") return "#collection";
    return batch && target !== "terrarium" && taskIdFromHash(destination) === null
      ? taskHash(target, batch.plants[0].id) : destination;
  }

  // Hash changes from browser history bypass link handlers. Keep feedback visible until archive commits.
  useEffect(() => {
    if (restoring.current) {
      restoring.current = false;
      if (requested !== "terrarium") {
        history.replaceState(history.state, "", "#terrarium");
        window.dispatchEvent(new HashChangeEvent("hashchange"));
      }
      return;
    }
    if (batch && requested !== "terrarium" && hash === location.hash) void leaveFeedback(feedbackDestination(hash));
  }, [hash, batch?.batchId]);

  useEffect(() => {
    if (page === "terrarium") return;
    const heading = document.querySelector<HTMLElement>(taskId ? "[data-task-detail] h2" : "#content h1");
    heading?.focus();
  }, [page, taskId]);

  return <Layout page={page}
    onNavigate={batch ? destination => leaveFeedback(feedbackDestination(destination)) : undefined}>
    {page === "terrarium" && <TerrariumPage onLeaveFeedback={leaveFeedback} archiveError={archiveError} guide={guide} onGuide={setGuide} />}
    {page === "collection" && <CollectionPage taskId={taskId} />}
    {page === "report" && <ReportPage taskId={taskId} />}
    <DemoTools />
  </Layout>;
}
