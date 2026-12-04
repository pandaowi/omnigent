import { CheckCircle2Icon, CircleSlashIcon, InboxIcon, XCircleIcon } from "lucide-react";
import { inboxResults } from "@/lib/inboxResults";
import { parseToolOutput, toolErrorMessage } from "@/lib/toolValue";
import { FilePathAwareMessageResponse } from "./ChatMarkdown";
import { ToolErrorBox } from "./ToolCodePanel";
import { ToolValueView } from "./ToolValueView";
import type { ToolBodyProps } from "./toolViews";

export function InboxResultsBody({ call }: ToolBodyProps) {
  if (call.output === null) return null;
  const parsed = parseToolOutput(call.output);
  const error = toolErrorMessage(parsed);
  if (error || call.state === "output-error") {
    return <ToolErrorBox>{error || parsed.text}</ToolErrorBox>;
  }
  if (parsed.kind === "json") return <ToolValueView value={parsed.value} />;
  const results = inboxResults(parsed.text);
  return (
    <div className="min-w-0 space-y-3" aria-label="Inbox results">
      {results.map((result) => {
        const Icon =
          result.status === "completed"
            ? CheckCircle2Icon
            : result.status === "failed"
              ? XCircleIcon
              : result.status === "cancelled"
                ? CircleSlashIcon
                : InboxIcon;
        const status =
          result.status === "completed"
            ? "Completed"
            : result.status === "failed"
              ? "Failed"
              : result.status === "cancelled"
                ? "Cancelled"
                : null;
        return (
          <section
            key={`${result.title}:${result.status}:${result.body}`}
            className="min-w-0 overflow-hidden rounded-lg border border-border/60 bg-background/40"
          >
            <header className="chat-activity-text flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-border/50 bg-muted/20 px-3 py-2">
              <Icon
                aria-hidden="true"
                className={`size-3.5 shrink-0 ${result.status === "failed" ? "text-destructive" : "text-primary"}`}
              />
              <span className="min-w-0 flex-1 break-words font-medium text-foreground [overflow-wrap:anywhere]">
                {result.title}
              </span>
              {status && (
                <span
                  className={`shrink-0 ${result.status === "failed" ? "text-destructive" : "text-muted-foreground"}`}
                >
                  {status}
                </span>
              )}
            </header>
            <FilePathAwareMessageResponse
              literalHtml
              className="chat-markdown message-markdown min-w-0 px-3 py-2.5 text-message [overflow-wrap:anywhere]"
            >
              {result.body || "No messages returned."}
            </FilePathAwareMessageResponse>
          </section>
        );
      })}
    </div>
  );
}
