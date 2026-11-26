import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import type { ChildSessionInfo } from "@/hooks/useChildSessions";
import { AGENT_ASSISTANCE_DISPATCH_NOTICE, SESSION_MENTION_HINT } from "@/lib/composerMentions";
import { AgentAssistanceSummary } from "./AgentAssistanceSummary";

const mock = vi.hoisted(() => ({ children: [] as ChildSessionInfo[] }));
vi.mock("@/hooks/useChildSessions", () => ({
  useChildSessions: () => ({ children: mock.children, isLoading: false, error: null }),
}));
vi.mock("@/shell/subagentPanelOpener", () => ({ useOpenSubagentInPanel: () => vi.fn() }));
afterEach(cleanup);
const text = `[Session: "Reviewer" id=child subagent=yes] review this\n\n${SESSION_MENTION_HINT}\n\n${AGENT_ASSISTANCE_DISPATCH_NOTICE}`;

it.each(["running", "completed", "failed"])(
  "renders the actual %s child status with a link to the child",
  (status) => {
    mock.children = [
      {
        id: "child",
        title: "Review",
        task_summary: "Review application",
        tool: "Reviewer",
        session_name: "Review",
        current_task_status: status,
        busy: status === "running",
        last_message_preview: null,
        pending_elicitations_count: 0,
      } as ChildSessionInfo,
    ];
    render(
      <MemoryRouter>
        <AgentAssistanceSummary text={text} parentId="parent" />
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: "Open Reviewer agent" })).toHaveAttribute(
      "href",
      expect.stringContaining("/c/child"),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      status === "running" ? "Working" : status === "completed" ? "Done" : "Failed",
    );
    expect(screen.getByText("Review application")).toBeInTheDocument();
    expect(screen.queryByText(/sys_session|already been dispatched/)).toBeNull();
  },
);

it("does not invent an active status when the child cannot be found", () => {
  mock.children = [];
  render(
    <MemoryRouter>
      <AgentAssistanceSummary text={text} parentId="parent" />
    </MemoryRouter>,
  );
  expect(screen.getByRole("status")).toHaveTextContent("Status unavailable");
});
