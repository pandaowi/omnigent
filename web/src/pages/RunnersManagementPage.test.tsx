import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import * as api from "@/lib/runnersApi";
import type { HostAssignments } from "@/lib/runnersApi";
import { RunnersManagementPage } from "./RunnersManagementPage";

vi.mock("@/hooks/useIsAdmin", () => ({ useIsAdmin: vi.fn() }));
vi.mock("@/lib/runnersApi", () => ({
  fetchHostsList: vi.fn(),
  fetchOrganizations: vi.fn(),
  fetchHostAssignments: vi.fn(),
  assignOrgToHost: vi.fn(),
  unassignOrgFromHost: vi.fn(),
  unassignUserFromHost: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(useIsAdmin).mockReturnValue(true);
  vi.mocked(api.fetchHostsList).mockResolvedValue([
    {
      host_id: "runner-a",
      name: "Runner Alpha",
      owner: "owner",
      status: "online",
      configured_harnesses: { "codex-native": true },
    },
    { host_id: "runner-b", name: "Runner Beta", owner: "owner", status: "offline" },
  ]);
  vi.mocked(api.fetchOrganizations).mockResolvedValue([
    {
      id: "engineering",
      name: "Engineering",
      description: null,
      created_by: "owner",
      created_at: 1,
      member_count: 1,
    },
  ]);
  vi.mocked(api.fetchHostAssignments).mockResolvedValue({ users: [], organizations: [] });
  vi.mocked(api.assignOrgToHost).mockResolvedValue(true);
});
afterEach(cleanup);

function mount() {
  render(
    <MemoryRouter>
      <RunnersManagementPage />
    </MemoryRouter>,
  );
}

it("keeps runner management restricted to administrators", () => {
  vi.mocked(useIsAdmin).mockReturnValue(false);
  mount();
  expect(screen.getByText(/Admin privileges required/)).toBeInTheDocument();
  expect(api.fetchHostsList).not.toHaveBeenCalled();
});

it("filters the directory through the themed connection-status menu", async () => {
  mount();
  await screen.findByRole("button", { name: "Manage access for Runner Alpha" });
  fireEvent.click(screen.getByRole("combobox", { name: "Filter Runner status" }));
  fireEvent.click(await screen.findByRole("option", { name: "Offline" }));
  expect(screen.getByRole("button", { name: "Manage access for Runner Beta" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Manage access for Runner Alpha" })).toBeNull();
});

it("replaces an assignment-load failure with a retry action", async () => {
  vi.mocked(api.fetchHostAssignments)
    .mockResolvedValueOnce(null)
    .mockResolvedValue({ users: [], organizations: [] });
  mount();
  fireEvent.click(await screen.findByRole("button", { name: "Manage access for Runner Alpha" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not load Runner assignments");
  fireEvent.click(screen.getByRole("button", { name: "Retry assignments" }));
  expect(await screen.findByText("No divisions assigned.")).toBeInTheDocument();
});

it("assigns the selected division and reloads saved access", async () => {
  vi.mocked(api.fetchHostAssignments)
    .mockResolvedValueOnce({ users: [], organizations: [] })
    .mockResolvedValue({
      users: [],
      organizations: [
        { organization_id: "engineering", name: "Engineering", created_at: 1, allowed_models: [] },
      ],
    });
  mount();
  fireEvent.click(await screen.findByRole("button", { name: "Manage access for Runner Alpha" }));
  const picker = await screen.findByRole("combobox", { name: "Assign a division" });
  fireEvent.click(picker);
  fireEvent.click(await screen.findByRole("option", { name: "Engineering" }));
  fireEvent.click(screen.getByRole("button", { name: "Assign division" }));
  await waitFor(() => expect(api.assignOrgToHost).toHaveBeenCalledWith("runner-a", "engineering"));
  expect(
    await screen.findByRole("button", { name: "Remove division Engineering" }),
  ).toBeInTheDocument();
  expect(screen.getByText("No models allowed")).toBeInTheDocument();
});

it("does not display another Runner's late assignment response", async () => {
  let finish!: (value: HostAssignments) => void;
  const pending = new Promise<HostAssignments>((resolve) => {
    finish = resolve;
  });
  vi.mocked(api.fetchHostAssignments)
    .mockReturnValueOnce(pending)
    .mockResolvedValue({ users: [], organizations: [] });
  mount();
  fireEvent.click(await screen.findByRole("button", { name: "Manage access for Runner Alpha" }));
  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  fireEvent.click(screen.getByRole("button", { name: "Manage access for Runner Beta" }));
  await screen.findByText("No divisions assigned.");
  await act(async () =>
    finish({
      users: [],
      organizations: [{ organization_id: "old", name: "Old assignment", created_at: 1 }],
    }),
  );
  const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByRole("heading", { name: "Runner Beta" })).toBeInTheDocument();
  expect(within(dialog).queryByText("Old assignment")).toBeNull();
});
