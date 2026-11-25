import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, expect, it } from "vitest";
import { TeamCompositionCard, parseTeamRoles } from "./TeamCompositionCard";

afterEach(cleanup);

it("parses a role at the beginning of the instructions", () => {
  expect(parseTeamRoles("### Role 1: Coordinator\n- **Assigned Harness Engine**: codex")).toEqual([
    expect.objectContaining({ roleName: "Coordinator", harness: "codex" }),
  ]);
});

function CurrentPath() {
  return <output aria-label="Current path">{useLocation().pathname}</output>;
}

it("uses source avatars and opens the source agent from the card", () => {
  render(
    <MemoryRouter>
      <TeamCompositionCard
        agentName="example-squad"
        canEdit
        roles={[
          {
            id: "role_1",
            roleName: "Coordinator",
            focus: "Plan work",
            harness: "codex",
            agentId: "source-id",
            avatar: "dragon",
          },
        ]}
      />
      <CurrentPath />
    </MemoryRouter>,
  );
  const links = screen.getAllByRole("link", { name: "Open Coordinator agent details" });
  expect(links).toHaveLength(2);
  expect(within(links[1]).getByRole("img", { name: "Dragon" })).toBeVisible();
  fireEvent.click(links[1]);
  expect(screen.getByLabelText("Current path")).toHaveTextContent(
    "/settings/custom-agents/source-id",
  );
});

it("does not invent a source link for legacy roles", () => {
  render(
    <MemoryRouter>
      <TeamCompositionCard
        agentName="legacy-squad"
        canEdit={false}
        roles={[{ id: "role_1", roleName: "Reviewer", focus: "Review work", harness: "codex" }]}
      />
    </MemoryRouter>,
  );
  expect(screen.queryByRole("link")).toBeNull();
  expect(screen.getAllByText("Reviewer")).toHaveLength(2);
});
