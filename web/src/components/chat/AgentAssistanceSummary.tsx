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
      className="mt-3 space-y-2 border-t border-border/70 pt-3"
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
            className="flex items-center gap-3 rounded-lg border border-border bg-card/60 px-3 py-2.5 text-sm hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <AgentAvatar
                avatar={child?.labels?.["omnigent.agent_mention_avatar"]}
                className="size-4"
              />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{mention.title}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {child?.task_summary || "Agent assistance"}
              </span>
            </span>
            <span
              role="status"
              title={error?.message || status?.details}
              className={`flex shrink-0 items-center gap-1.5 text-xs ${status?.activity === "failed" ? "text-destructive" : "text-muted-foreground"}`}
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
