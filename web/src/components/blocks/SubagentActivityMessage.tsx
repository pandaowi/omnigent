import { BotIcon } from "lucide-react";
import { useIsMobileViewport } from "@/hooks/useIsMobileViewport";
import { Link, useLocation } from "@/lib/routing";
import { sessionNavigationSearch } from "@/lib/sessionNavigation";
import { readSubagentActivity } from "@/lib/subagentActivity";
import { useOpenSubagentInPanel } from "@/shell/subagentPanelOpener";

export function SubagentActivityMessage({ data }: { data: Record<string, unknown> }) {
  const { search } = useLocation();
  const isMobile = useIsMobileViewport();
  const openInPanel = useOpenSubagentInPanel();
  const activity = readSubagentActivity(data);
  if (!activity) return null;
  const params = new URLSearchParams(sessionNavigationSearch(search));
  if (isMobile) params.set("view", "chat");
  else params.set("panel", "agents");
  const to = {
    pathname: `/c/${encodeURIComponent(activity.sessionId)}`,
    search: params.toString(),
  };
  let label = activity.phase === "delegated" ? "Started" : "Completed";
  if (activity.phase === "returned") {
    if (activity.status === "failed") label = "Failed";
    if (["cancelled", "killed", "stopped"].includes(activity.status ?? "")) label = "Stopped";
  }
  return (
    <div
      className="chat-activity-text not-prose my-0.5 flex w-full min-w-0 items-center text-muted-foreground"
      data-testid="subagent-activity"
      data-phase={activity.phase}
      data-child-session-id={activity.sessionId}
    >
      <div className="flex min-w-0 w-full items-start gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-muted/30">
        <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          <BotIcon aria-hidden="true" className="size-3.5" />
        </span>
        <span className="min-w-0 break-words [overflow-wrap:anywhere]">
          <span className="text-muted-foreground mr-1.5">{label}</span>
          <Link
            to={to}
            onClick={(event) => {
              openInPanel(activity.sessionId, event);
            }}
            className="rounded font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            {activity.title}
          </Link>
        </span>
      </div>
    </div>
  );
}
