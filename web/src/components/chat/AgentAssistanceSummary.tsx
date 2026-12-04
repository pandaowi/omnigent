import { AgentAvatar } from "@/components/AgentAvatar";
import { RunningDot } from "@/components/RunningDot";
import { useChildSessions } from "@/hooks/useChildSessions";
import { dispatchedAgentMentions } from "@/lib/composerMentions";
import { Link, useLocation } from "@/lib/routing";
import { sessionNavigationSearch } from "@/lib/sessionNavigation";
import { useOpenSubagentInPanel } from "@/shell/subagentPanelOpener";
import { activityDotClassName, childStatus } from "@/shell/subagentStatus";

export function AgentAssistanceSummary({
  text,
  parentId,
}: {
  text: string;
  parentId: string | null;
}) {
  const mentions = dispatchedAgentMentions(text);
  if (!mentions.length) return null;
  return <AssistanceRows mentions={mentions} parentId={parentId} />;
}

function AssistanceRows({
  mentions,
  parentId,
}: {
  mentions: ReturnType<typeof dispatchedAgentMentions>;
  parentId: string | null;
}) {
  const { children, isLoading, error } = useChildSessions(parentId);
  const { search } = useLocation();
  const openInPanel = useOpenSubagentInPanel();
  return (
    <div
      className="mt-2 overflow-hidden rounded-lg border border-border/60 bg-card/40 divide-y divide-border/50"
      role="group"
      aria-label="Agent assistance"
    >
      {mentions.map((mention) => {
        const child = children.find((entry) => entry.id === mention.id);
        const status = child ? childStatus(child) : null;
        const label = status?.label || (isLoading ? "Loading status…" : "Status unavailable");
        const params = new URLSearchParams(sessionNavigationSearch(search));
        params.set("agents", "1");
        return (
          <Link
            key={mention.id}
            to={{
              pathname: `/c/${encodeURIComponent(mention.id)}`,
              search: `?${params.toString()}`,
            }}
            onClick={(event) => openInPanel(mention.id, event)}
            aria-label={`Open ${mention.title} agent`}
            className="chat-activity-text grid min-w-0 grid-cols-[1.5rem_minmax(0,1fr)] items-center gap-x-2 gap-y-1 px-2.5 py-2 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:grid-cols-[1.5rem_minmax(0,1fr)_auto]"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <AgentAvatar
                avatar={child?.labels?.["omnigent.agent_mention_avatar"]}
                className="size-4"
              />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{mention.title}</span>
              <span className="block truncate text-[length:inherit] text-muted-foreground">
                {child?.task_summary || "Agent assistance"}
              </span>
            </span>
            <span
              role="status"
              title={error?.message || status?.details}
              className={`col-start-2 flex min-w-0 items-center gap-1.5 sm:col-start-auto ${status?.activity === "failed" ? "text-destructive" : "text-muted-foreground"}`}
            >
              {status?.activity === "working" ? (
                <RunningDot />
              ) : (
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${status?.activity === "awaiting" ? "bg-warning" : status ? activityDotClassName(status.activity) : "bg-muted-foreground"}`}
                />
              )}
              {label}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
