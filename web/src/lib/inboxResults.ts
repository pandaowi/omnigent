export interface InboxResult {
  title: string;
  status: "completed" | "failed" | "cancelled" | null;
  body: string;
}

/** Decode legacy inbox envelopes for display; unrecognized content stays intact. */
export function inboxResults(text: string): InboxResult[] {
  return text.split(/\r?\n\r?\n(?=\[System: )/).map((entry) => {
    const match =
      /^\[System: (sub-agent )?task \S+ (completed|failed|cancelled) — ([\s\S]*)\]$/.exec(
        entry.trim(),
      );
    if (!match) return { title: "Inbox message", status: null, body: entry };
    const [, , status, content] = match;
    const separator =
      / (returned: |error: |produced no output(?:, superseding its earlier cancelled notice)?$)|; output before cancellation: /.exec(
        content,
      );
    const target = separator ? content.slice(0, separator.index) : content;
    const colon = target.indexOf(":");
    const title = colon >= 0 ? target.slice(colon + 1).trim() : target.trim();
    const body = separator ? content.slice(separator.index + separator[0].length) : "";
    return {
      title: /^squad_member_[a-f\d]+$/.test(title) || !title ? "Agent result" : title,
      status: status as InboxResult["status"],
      body:
        readableInboxBody(body) ||
        (status === "cancelled" ? "Task cancelled without output." : "No output returned."),
    };
  });
}

/** Some legacy completions join narration to the first Markdown table row. */
function readableInboxBody(body: string): string {
  const lines = body.split("\n");
  let fence: string | null = null;
  return lines
    .map((line, index) => {
      const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
      if (marker) {
        if (fence === null) fence = marker;
        else if (marker[0] === fence[0] && marker.length >= fence.length) fence = null;
        return line;
      }
      if (fence === null && /^\s*\|(?:\s*:?-{3,}:?\s*\|)+\s*$/.test(lines[index + 1] ?? "")) {
        return line.replace(/^([^|]+[.!?])\s*\|/, "$1\n\n|");
      }
      return line;
    })
    .join("\n");
}
