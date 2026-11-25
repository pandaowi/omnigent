import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CreateTeamPage } from "./CreateTeamPage";

vi.mock("@/lib/agentLabels", () => ({
  useBrainHarnessLabels: () => ({ codex: "Codex" }),
  useAcpHarnessIds: () => new Set(),
}));
vi.mock("@/hooks/useCustomAgents", () => ({
  useCustomAgents: (scope: string) => ({
    data: {
      pages: [
        {
          data:
            scope === "user"
              ? [
                  {
                    id: "leader-id",
                    name: "leader",
                    display_name: "Coordinator",
                    harness: "codex",
                    model: "test-model",
                  },
                  { id: "member-id", name: "reviewer", display_name: "Reviewer", harness: "codex" },
                ]
              : [],
        },
      ],
    },
  }),
}));
afterEach(cleanup);

it("blocks saving unresolved legacy roles rather than erasing them", () => {
  render(
    <CreateTeamPage
      isEditMode
      initialIdentifier="squad"
      initialLeaderName="Missing leader"
      initialMemberNames={["Missing reviewer"]}
      onCancel={vi.fn()}
      onSave={vi.fn()}
    />,
  );
  expect(screen.getByRole("alert")).toHaveTextContent("Missing reviewer");
  expect(screen.getByRole("button", { name: "Save Squad" })).toBeDisabled();
});

it("restores stable IDs and submits registered source IDs for full bundle composition", async () => {
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(
    <CreateTeamPage
      isEditMode
      initialIdentifier="squad"
      initialLeaderName="leader-id"
      initialMemberNames={["member-id"]}
      onCancel={vi.fn()}
      onSave={onSave}
    />,
  );
  expect(screen.getByRole("button", { name: /Coordinator/ })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Save Squad" }));
  await waitFor(() =>
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "squad",
        squad: { leaderId: "leader-id", memberIds: ["member-id"] },
      }),
    ),
  );
});
