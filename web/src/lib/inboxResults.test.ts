import { describe, expect, it } from "vitest";
import { inboxResults } from "./inboxResults";

const completion = (body: string) =>
  `[System: sub-agent task child-one completed — squad_member_abc123:Frontend review returned: ${body}]`;

describe("inboxResults", () => {
  it("separates agent results without swallowing Markdown brackets", () => {
    const body = "[Report](https://example.com/report)\n\n- Ready\n- [x] Verified";
    const results = inboxResults(
      `${completion(body)}\n\n[System: sub-agent task child-two failed — reviewer:Security review error: **Denied**]`,
    );
    expect(results).toEqual([
      { title: "Frontend review", status: "completed", body },
      { title: "Security review", status: "failed", body: "**Denied**" },
    ]);
  });
  it("repairs legacy narration joined to a table header", () => {
    const table = "Checked.| Item | Value |\n|---|---|\n| User | `coder` |";
    expect(inboxResults(completion(table))[0].body).toBe(
      "Checked.\n\n| Item | Value |\n|---|---|\n| User | `coder` |",
    );
  });
  it("preserves fenced output and standard tables", () => {
    const body =
      "```text\nChecked.| Item | Value |\n|---|---|\n```\n\nItem | Value\n---|---\nA | B";
    expect(inboxResults(completion(body))[0].body).toBe(body);
  });
  it.each([
    [
      "[System: sub-agent task x completed — squad_member_abc123 produced no output]",
      "Agent result",
      "completed",
      "No output returned.",
    ],
    [
      "[System: sub-agent task x cancelled — reviewer:Review]",
      "Review",
      "cancelled",
      "Task cancelled without output.",
    ],
    [
      "[System: sub-agent task x cancelled — reviewer:Review; output before cancellation: Partial result]",
      "Review",
      "cancelled",
      "Partial result",
    ],
    ["[System: task x completed — check returned: OK]", "check", "completed", "OK"],
    [
      "Inbox is empty — no completed tasks.",
      "Inbox message",
      null,
      "Inbox is empty — no completed tasks.",
    ],
    ["[System: unknown format]", "Inbox message", null, "[System: unknown format]"],
  ])("handles %s", (text, title, status, body) => {
    expect(inboxResults(text as string)).toEqual([{ title, status, body }]);
  });
});
