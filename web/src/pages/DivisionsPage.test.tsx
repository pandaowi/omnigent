import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { listUsers } from "@/lib/accountsApi";
import * as api from "@/lib/runnersApi";
import { DivisionsPage } from "./DivisionsPage";

vi.mock("@/hooks/useIsAdmin", () => ({ useIsAdmin: vi.fn() }));
vi.mock("@/lib/accountsApi", () => ({ listUsers: vi.fn() }));
vi.mock("@/lib/runnersApi", () => ({
  fetchOrganizations: vi.fn(),
  fetchHostsList: vi.fn(),
  fetchOrganizationDetails: vi.fn(),
  createOrganization: vi.fn(),
  deleteOrganization: vi.fn(),
  addMemberToOrganization: vi.fn(),
  removeMemberFromOrganization: vi.fn(),
  updateOrganizationMemberRole: vi.fn(),
  fetchRunnerReadyHarnesses: vi.fn(),
  assignOrgToHost: vi.fn(),
  unassignOrgFromHost: vi.fn(),
}));
const engineering: api.OrganizationItem = {
  id: "engineering",
  name: "Engineering",
  description: "Application team",
  created_by: "admin",
  created_at: 1,
  member_count: 1,
  supervisors: ["lead"],
  assigned_hosts: [],
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(useIsAdmin).mockReturnValue(true);
  vi.mocked(api.fetchOrganizations).mockResolvedValue([engineering]);
  vi.mocked(api.fetchHostsList).mockResolvedValue([
    { host_id: "runner", name: "Development Runner", owner: "admin", status: "online" },
  ]);
  vi.mocked(listUsers).mockResolvedValue([
    { id: "alice", is_admin: false, has_password: true, created_at: 1, last_login_at: null },
  ]);
  vi.mocked(api.fetchOrganizationDetails).mockResolvedValue({
    ...engineering,
    members: [{ user_id: "lead", role: "supervisor", created_at: 1 }],
  });
  vi.mocked(api.fetchRunnerReadyHarnesses).mockResolvedValue([
    { harnessKey: "codex", harnessName: "Codex", models: ["model-alpha"] },
  ]);
  vi.mocked(api.createOrganization).mockResolvedValue({
    ...engineering,
    id: "new",
    name: "Research",
  });
  vi.mocked(api.addMemberToOrganization).mockResolvedValue(true);
  vi.mocked(api.assignOrgToHost).mockResolvedValue(true);
});
afterEach(cleanup);

it("searches the division directory by supervisor", async () => {
  render(<DivisionsPage />);
  await screen.findByRole("button", { name: "Engineering" });
  fireEvent.change(screen.getByRole("textbox", { name: "Search divisions" }), {
    target: { value: "lead" },
  });
  expect(screen.getByRole("button", { name: "Manage members of Engineering" })).toBeInTheDocument();
  fireEvent.change(screen.getByRole("textbox", { name: "Search divisions" }), {
    target: { value: "other" },
  });
  expect(screen.getByText("No matching divisions")).toBeInTheDocument();
});

it("creates a division from labeled fields", async () => {
  render(<DivisionsPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Create division" }));
  const dialog = screen.getByRole("dialog");
  fireEvent.change(within(dialog).getByLabelText("Division name"), {
    target: { value: " Research " },
  });
  fireEvent.click(within(dialog).getByRole("button", { name: "Create division" }));
  await waitFor(() => expect(api.createOrganization).toHaveBeenCalledWith("Research", undefined));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it("adds a supervisor through the themed member and role selectors", async () => {
  render(<DivisionsPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Manage members of Engineering" }));
  fireEvent.click(await screen.findByRole("combobox", { name: "Member" }));
  fireEvent.click(await screen.findByRole("option", { name: "alice" }));
  fireEvent.click(screen.getByRole("combobox", { name: "Role" }));
  fireEvent.click(await screen.findByRole("option", { name: "Supervisor" }));
  fireEvent.click(screen.getByRole("button", { name: "Add member" }));
  await waitFor(() =>
    expect(api.addMemberToOrganization).toHaveBeenCalledWith("engineering", "alice", "supervisor"),
  );
});

it("requires a nonempty selected-model policy before saving Runner access", async () => {
  render(<DivisionsPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Manage Runners for Engineering" }));
  fireEvent.click(await screen.findByRole("radio", { name: "Selected models" }));
  expect(screen.getByRole("button", { name: "Save assignment" })).toBeDisabled();
  expect(api.assignOrgToHost).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("checkbox", { name: "model-alpha" }));
  fireEvent.click(screen.getByRole("button", { name: "Save assignment" }));
  await waitFor(() =>
    expect(api.assignOrgToHost).toHaveBeenCalledWith("runner", "engineering", ["model-alpha"]),
  );
});

it("keeps creation, Runner assignment, and role promotion controls admin-only", async () => {
  vi.mocked(useIsAdmin).mockReturnValue(false);
  render(<DivisionsPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Manage members of Engineering" }));
  await screen.findByRole("dialog");
  expect(screen.queryByRole("button", { name: "Create division" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Manage Runners for Engineering" })).toBeNull();
  expect(screen.queryByRole("combobox", { name: "Role" })).toBeNull();
  expect(screen.queryByRole("button", { name: /Demote lead/ })).toBeNull();
});
