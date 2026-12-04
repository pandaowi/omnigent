// Tests for the admin MembersPage (invite, password reset, delete user).
//
// Browser e2e is impractical (admin/accounts-gated — would need a second
// authenticated server), so the surface is pinned here by mocking the
// mode-agnostic identity probe (resolveIdentity/getCurrentIsAdmin gate admin),
// accountsApi (listUsers/createInvite/resetUserPassword/deleteUser drive the
// table + actions), and useServerInfo (accounts_enabled toggles the
// manage-vs-read-only surface — the latter is the OIDC case).

import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MembersPage } from "./MembersPage";
import type { AccountListEntry } from "@/lib/accountsApi";
import * as accountsApi from "@/lib/accountsApi";
import * as identity from "@/lib/identity";
import * as runnersApi from "@/lib/runnersApi";
import { SERVER_INFO_OFFLINE_FALLBACK } from "@/lib/bootCapabilities";

const mocks = vi.hoisted(() => ({
  accountsEnabled: true,
  loginUrl: null as string | null,
  serverVersion: "0.3.0.dev0" as string | null,
  singleUser: false,
  bootFallback: false,
}));

vi.mock("@/lib/CapabilitiesContext", () => ({
  useServerInfo: () =>
    mocks.bootFallback
      ? SERVER_INFO_OFFLINE_FALLBACK
      : {
          accounts_enabled: mocks.accountsEnabled,
          login_url: mocks.loginUrl,
          server_version: mocks.serverVersion,
          single_user: mocks.singleUser,
        },
}));
const identityUpdates = vi.hoisted(() => new Set<() => void>());

vi.mock("@/lib/identity", async (importOriginal) => ({
  ...(await importOriginal<typeof identity>()),
  resolveIdentity: vi.fn(),
  getCurrentIsAdmin: vi.fn(),
  getCurrentIsSupervisor: vi.fn().mockReturnValue(false),
  getCurrentUserId: vi.fn(),
  subscribeIdentity: (listener: () => void) => {
    identityUpdates.add(listener);
    return () => identityUpdates.delete(listener);
  },
}));

beforeEach(() => identityUpdates.clear());
vi.mock("@/lib/accountsApi", () => ({
  listUsers: vi.fn(),
  createInvite: vi.fn(),
  resetUserPassword: vi.fn(),
  deleteUser: vi.fn(),
}));

vi.mock("@/lib/runnersApi", () => ({
  fetchHostsList: vi.fn(),
  fetchExecutionOverview: vi.fn(),
  fetchOrganizations: vi.fn(),
  fetchRunnerReadyHarnesses: vi.fn(),
  updateUserExecution: vi.fn(),
  addMemberToOrganization: vi.fn(),
  removeMemberFromOrganization: vi.fn(),
  updateOrganizationMemberRole: vi.fn(),
}));

function user(overrides: Partial<AccountListEntry> = {}): AccountListEntry {
  return {
    id: "bob",
    is_admin: false,
    created_at: null,
    last_login_at: null,
    has_password: true,
    ...overrides,
  };
}

function renderPage(route = "/settings/members") {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <MembersPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  mocks.accountsEnabled = true;
  mocks.loginUrl = null;
  mocks.serverVersion = "0.3.0.dev0";
  mocks.singleUser = false;
  mocks.bootFallback = false;
  vi.mocked(runnersApi.fetchHostsList).mockResolvedValue([]);
  vi.mocked(runnersApi.fetchExecutionOverview).mockResolvedValue({});
  vi.mocked(runnersApi.fetchOrganizations).mockResolvedValue([]);
  vi.mocked(runnersApi.fetchRunnerReadyHarnesses).mockResolvedValue([]);
  vi.mocked(runnersApi.updateUserExecution).mockResolvedValue(true);
  vi.mocked(identity.resolveIdentity).mockResolvedValue("admin");
  vi.mocked(identity.getCurrentIsAdmin).mockReturnValue(true);
  vi.mocked(identity.getCurrentIsSupervisor).mockReturnValue(false);
  vi.mocked(accountsApi.listUsers).mockResolvedValue([]);
  vi.mocked(accountsApi.createInvite).mockResolvedValue({
    ok: true,
    token: "tok",
    register_url: "https://app.example.com/register?invite=tok",
    expires_at: 9_999_999_999,
    is_admin: false,
  });
  vi.mocked(accountsApi.resetUserPassword).mockResolvedValue({
    ok: true,
    id: "bob",
    new_password: "fresh-pw-123",
  });
  vi.mocked(accountsApi.deleteUser).mockResolvedValue({ ok: true });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("MembersPage gating", () => {
  it("waits through the boot fallback before reading admin access", async () => {
    mocks.bootFallback = true;
    vi.mocked(identity.getCurrentIsAdmin).mockReturnValue(false);
    const page = renderPage();
    await act(async () => {});
    expect(identity.getCurrentIsAdmin).not.toHaveBeenCalled();
    expect(accountsApi.listUsers).not.toHaveBeenCalled();

    mocks.bootFallback = false;
    vi.mocked(identity.getCurrentIsAdmin).mockReturnValue(true);
    page.rerender(
      <MemoryRouter>
        <MembersPage />
      </MemoryRouter>,
    );
    await waitFor(() => expect(accountsApi.listUsers).toHaveBeenCalledOnce());
  });

  it("shows a loading state until the identity probe resolves", () => {
    vi.mocked(identity.resolveIdentity).mockReturnValue(new Promise(() => {})); // never resolves
    renderPage();
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  it("loads members when identity recovers while the page stays open", async () => {
    vi.mocked(identity.resolveIdentity).mockResolvedValue(null);
    vi.mocked(identity.getCurrentUserId).mockReturnValue(null);
    vi.mocked(identity.getCurrentIsAdmin).mockReturnValue(false);
    const view = renderPage();
    await waitFor(() => expect(identity.resolveIdentity).toHaveBeenCalled());
    expect(accountsApi.listUsers).not.toHaveBeenCalled();

    vi.mocked(identity.getCurrentUserId).mockReturnValue("admin");
    vi.mocked(identity.getCurrentIsAdmin).mockReturnValue(true);
    act(() => {
      for (const listener of identityUpdates) listener();
    });

    expect(await screen.findByRole("button", { name: /Invite member/ })).toBeInTheDocument();
    act(() => {
      for (const listener of identityUpdates) listener();
    });
    expect(accountsApi.listUsers).toHaveBeenCalledOnce();
    view.unmount();
    expect(identityUpdates.size).toBe(0);
  });

  it("blocks non-admins with a permission message and never lists users", async () => {
    vi.mocked(identity.resolveIdentity).mockResolvedValue("alice");
    vi.mocked(identity.getCurrentIsAdmin).mockReturnValue(false);
    renderPage();
    expect(
      await screen.findByText("You don't have permission to manage members."),
    ).toBeInTheDocument();
    expect(accountsApi.listUsers).not.toHaveBeenCalled();
  });

  it("stays in the loading state for an unauthenticated visitor (resolveIdentity redirects)", async () => {
    // resolveIdentity returns null AND owns the login redirect, so the page
    // just never leaves its loading state — it must NOT list users.
    vi.mocked(identity.resolveIdentity).mockResolvedValue(null);
    renderPage();
    await waitFor(() => expect(identity.getCurrentIsAdmin).not.toHaveBeenCalled());
    expect(accountsApi.listUsers).not.toHaveBeenCalled();
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });
});

describe("MembersPage table", () => {
  it("renders an empty state when there are no members", async () => {
    renderPage();
    expect(await screen.findByText("No members yet.")).toBeInTheDocument();
  });

  it("lists members with role badges and marks the current admin", async () => {
    vi.mocked(accountsApi.listUsers).mockResolvedValue([
      user({ id: "admin", is_admin: true }),
      user({ id: "bob" }),
    ]);
    renderPage();

    const adminRow = (await screen.findByText("admin")).closest("tr")!;
    expect(within(adminRow).getByText("Admin")).toBeInTheDocument();
    expect(within(adminRow).getByText("(you)")).toBeInTheDocument();

    const bobRow = screen.getByText("bob").closest("tr")!;
    expect(within(bobRow).getByText("Member")).toBeInTheDocument();
  });

  it("disables Remove for the current user and Reset for external (passwordless) users", async () => {
    vi.mocked(accountsApi.listUsers).mockResolvedValue([
      user({ id: "admin", is_admin: true }),
      user({ id: "ext", has_password: false }),
    ]);
    renderPage();

    const adminRow = (await screen.findByText("admin")).closest("tr")!;
    expect(within(adminRow).getByRole("button", { name: /Remove/ })).toBeDisabled();

    const extRow = screen.getByText("ext").closest("tr")!;
    expect(within(extRow).getByRole("button", { name: /Reset/ })).toBeDisabled();
  });
});

describe("MembersPage actions", () => {
  it("resets a user's password and shows the new password once", async () => {
    vi.mocked(accountsApi.listUsers).mockResolvedValue([user({ id: "bob" })]);
    renderPage();

    const bobRow = (await screen.findByText("bob")).closest("tr")!;
    fireEvent.click(within(bobRow).getByRole("button", { name: /Reset/ }));

    await waitFor(() => expect(accountsApi.resetUserPassword).toHaveBeenCalledWith("bob"));
    // The new password renders in a readonly, copyable input.
    expect(await screen.findByDisplayValue("fresh-pw-123")).toBeInTheDocument();
    expect(screen.getByDisplayValue("fresh-pw-123")).toHaveAccessibleName("New password for bob");
  });

  it("deletes a user through the confirmation dialog and refreshes the list", async () => {
    vi.mocked(accountsApi.listUsers)
      .mockResolvedValueOnce([user({ id: "bob" })])
      .mockResolvedValue([]); // after delete → refresh returns empty
    renderPage();

    const bobRow = (await screen.findByText("bob")).closest("tr")!;
    fireEvent.click(within(bobRow).getByRole("button", { name: /Remove/ }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Remove bob?")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: /^Remove$/ }));

    await waitFor(() => expect(accountsApi.deleteUser).toHaveBeenCalledWith("bob"));
    expect(await screen.findByText("No members yet.")).toBeInTheDocument();
  });

  it("creates an invite and surfaces the single-use URL", async () => {
    renderPage();
    await screen.findByText("No members yet.");

    fireEvent.click(screen.getByRole("button", { name: /Invite member/ }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Create invite/ }));

    await waitFor(() => expect(accountsApi.createInvite).toHaveBeenCalledWith(false));
    // The single-use invite URL renders in a readonly, copyable input.
    expect(await screen.findByDisplayValue(/register\?invite=tok/)).toBeInTheDocument();
    expect(screen.getByDisplayValue(/register\?invite=tok/)).toHaveAccessibleName("Invite URL");
  });

  it("renders the invite and member rows from their Settings catalog entries", async () => {
    vi.mocked(accountsApi.listUsers).mockResolvedValue([user({ id: "bob" })]);
    renderPage();
    await screen.findByText("bob");

    expect(document.querySelector('[data-settings-item="members-invite"]')).not.toBeNull();
    expect(document.querySelector('[data-settings-item="members-list"]')).not.toBeNull();
    expect(
      document.querySelector('[data-settings-control="members-invite:invite"]'),
    ).toHaveAttribute("aria-label", "Invite member");
    const bobRow = screen.getByText("bob").closest("tr")!;
    expect(bobRow.querySelector('[data-settings-row-action="resetPassword"]')).not.toBeNull();
    expect(bobRow.querySelector('[data-settings-row-action="remove"]')).not.toBeNull();
    expect(document.querySelector('[data-settings-region="members-list:members"]')).not.toBeNull();
  });
});

describe("MembersPage in plain header/single-user mode", () => {
  beforeEach(() => {
    // Explicit single-user local runtime (single_user marker): no accounts,
    // no IdP. The /auth/users endpoint does not exist, so the page must skip
    // the fetch and show a "not available" message instead.
    mocks.accountsEnabled = false;
    mocks.loginUrl = null;
    mocks.serverVersion = "0.3.0.dev0";
    mocks.singleUser = true;
  });

  it("shows a not-available message and never calls listUsers", async () => {
    renderPage();
    expect(
      await screen.findByText("Member management is not available in single-user mode."),
    ).toBeInTheDocument();
    expect(accountsApi.listUsers).not.toHaveBeenCalled();
  });
});

describe("MembersPage under OIDC (read-only)", () => {
  beforeEach(() => {
    // OIDC: accounts disabled but login_url is non-null (IdP present).
    // The list still renders (admins can see who's provisioned), but every
    // management affordance is gone.
    mocks.accountsEnabled = false;
    mocks.loginUrl = "/auth/login";
  });

  it("lists users but offers no management actions", async () => {
    vi.mocked(accountsApi.listUsers).mockResolvedValue([
      user({ id: "admin", is_admin: true }),
      user({ id: "bob" }),
    ]);
    renderPage();

    // The list renders with role badges.
    const bobRow = (await screen.findByText("bob")).closest("tr")!;
    expect(within(bobRow).getByText("Member")).toBeInTheDocument();

    // No invite button, no per-row Reset/Remove, and a read-only notice.
    expect(screen.queryByRole("button", { name: /Invite member/ })).toBeNull();
    expect(document.querySelector('[data-settings-item="members-invite"]')).toBeNull();
    expect(within(bobRow).queryByRole("button", { name: /Reset/ })).toBeNull();
    expect(within(bobRow).queryByRole("button", { name: /Remove/ })).toBeNull();
    expect(screen.getByText(/added on first sign-in/)).toBeInTheDocument();
  });
});

it("chooses a startup model independently of the allowed-model policy", async () => {
  vi.mocked(accountsApi.listUsers).mockResolvedValue([user({ id: "bob" })]);
  vi.mocked(runnersApi.fetchHostsList).mockResolvedValue([
    { host_id: "runner", name: "Development Runner", owner: "admin", status: "online" },
  ]);
  vi.mocked(runnersApi.fetchExecutionOverview).mockResolvedValue({
    bob: {
      host_id: "runner",
      level: 1,
      harness: "codex-native",
      allowed_harnesses: ["codex-native"],
      default_model: "model-alpha",
      allowed_models: null,
    },
  });
  vi.mocked(runnersApi.fetchRunnerReadyHarnesses).mockResolvedValue([
    { harnessKey: "codex", harnessName: "Codex", models: ["model-alpha", "model-beta"] },
  ]);
  renderPage();
  fireEvent.click(await screen.findByRole("button", { name: "bob" }));
  const model = await screen.findByRole("combobox", { name: "Default model" });
  await waitFor(() => expect(model).toHaveTextContent("model-alpha"));
  expect(screen.getByRole("radio", { name: "All models" })).toBeChecked();
  fireEvent.click(model);
  fireEvent.click(await screen.findByRole("option", { name: "model-beta" }));
  fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
  await waitFor(() =>
    expect(runnersApi.updateUserExecution).toHaveBeenCalledWith(
      "bob",
      "runner",
      null,
      "codex-native",
      "model-beta",
      ["codex-native"],
    ),
  );
});

it("filters members through the themed role menu", async () => {
  vi.mocked(accountsApi.listUsers).mockResolvedValue([
    user({ id: "admin", is_admin: true }),
    user({ id: "bob" }),
  ]);
  renderPage();
  await screen.findByRole("button", { name: "bob" });
  fireEvent.click(screen.getByRole("combobox", { name: "Filter by role" }));
  fireEvent.click(await screen.findByRole("option", { name: "Member" }));
  expect(screen.getByRole("button", { name: "bob" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "admin" })).toBeNull();
});

describe("grouped member directory", () => {
  it("collapses and expands a division while retaining unique totals", async () => {
    vi.mocked(accountsApi.listUsers).mockResolvedValue([
      user({
        id: "shared",
        organizations: [
          { id: "engineering", name: "Engineering", role: "member" },
          { id: "finance", name: "Finance", role: "supervisor" },
        ],
      }),
    ]);
    renderPage();
    const engineering = await screen.findByRole("button", { name: "Toggle Engineering" });
    expect(screen.getAllByRole("button", { name: "shared" })).toHaveLength(2);
    expect(screen.getByText("1 of 1")).toBeInTheDocument();
    fireEvent.click(engineering);
    expect(engineering).toHaveAttribute("aria-expanded", "false");
    expect(screen.getAllByRole("button", { name: "shared" })).toHaveLength(1);
    fireEvent.click(engineering);
    expect(screen.getAllByRole("button", { name: "shared" })).toHaveLength(2);
  });

  it("shows only managed branches to a supervisor even with broader account data", async () => {
    vi.mocked(identity.getCurrentIsAdmin).mockReturnValue(false);
    vi.mocked(identity.getCurrentIsSupervisor).mockReturnValue(true);
    vi.mocked(identity.resolveIdentity).mockResolvedValue("lead");
    vi.mocked(accountsApi.listUsers).mockResolvedValue([
      user({
        id: "lead",
        organizations: [{ id: "engineering", name: "Engineering", role: "supervisor" }],
      }),
      user({
        id: "shared",
        organizations: [
          { id: "engineering", name: "Engineering", role: "member" },
          { id: "finance", name: "Finance", role: "supervisor" },
        ],
      }),
      user({ id: "outsider", organizations: [{ id: "finance", name: "Finance", role: "member" }] }),
      user({ id: "owner", is_admin: true }),
    ]);
    renderPage();
    await screen.findByRole("button", { name: "Toggle Engineering" });
    expect(screen.getByRole("button", { name: "shared" })).toBeInTheDocument();
    expect(screen.queryByText("Finance")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "outsider" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "owner" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Manage division membership for/ })).toBeNull();
    expect(screen.getByText("2 of 2")).toBeInTheDocument();
  });
});

it("opens Members filtered to the division from its resource detail link", async () => {
  vi.mocked(accountsApi.listUsers).mockResolvedValue([
    user({
      id: "engineer",
      organizations: [{ id: "engineering", name: "Engineering", role: "member" }],
    }),
    user({ id: "analyst", organizations: [{ id: "finance", name: "Finance", role: "member" }] }),
  ]);
  vi.mocked(runnersApi.fetchOrganizations).mockResolvedValue([
    {
      id: "engineering",
      name: "Engineering",
      description: null,
      created_by: "admin",
      created_at: 1,
      member_count: 1,
    },
    {
      id: "finance",
      name: "Finance",
      description: null,
      created_by: "admin",
      created_at: 1,
      member_count: 1,
    },
  ]);
  renderPage("/settings/members?division=engineering");
  expect(await screen.findByText("engineer")).toBeInTheDocument();
  expect(screen.queryByText("analyst")).toBeNull();
});

it.each([true, false])(
  "manages division membership from Members (existing=%s)",
  async (existing) => {
    vi.mocked(accountsApi.listUsers).mockResolvedValue([
      user({
        organizations: existing ? [{ id: "engineering", name: "Engineering", role: "member" }] : [],
      }),
    ]);
    vi.mocked(runnersApi.fetchOrganizations).mockResolvedValue([
      {
        id: "engineering",
        name: "Engineering",
        description: null,
        created_by: "admin",
        created_at: 1,
        member_count: 1,
      },
    ]);
    vi.mocked(runnersApi.updateOrganizationMemberRole).mockResolvedValue(true);
    vi.mocked(runnersApi.addMemberToOrganization).mockResolvedValue(true);
    renderPage();
    fireEvent.click(
      await screen.findByRole("button", { name: "Manage division membership for bob" }),
    );
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("combobox", { name: "Division role" }));
    fireEvent.click(await screen.findByRole("option", { name: "Supervisor" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Save membership" }));
    await waitFor(() =>
      expect(
        existing ? runnersApi.updateOrganizationMemberRole : runnersApi.addMemberToOrganization,
      ).toHaveBeenCalledWith("engineering", "bob", "supervisor"),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  },
);

it("removes division membership from Members after confirmation", async () => {
  vi.mocked(accountsApi.listUsers).mockResolvedValue([
    user({ organizations: [{ id: "engineering", name: "Engineering", role: "member" }] }),
  ]);
  vi.mocked(runnersApi.fetchOrganizations).mockResolvedValue([
    {
      id: "engineering",
      name: "Engineering",
      description: null,
      created_by: "admin",
      created_at: 1,
      member_count: 1,
    },
  ]);
  vi.mocked(runnersApi.removeMemberFromOrganization).mockResolvedValue(true);
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  try {
    renderPage();
    fireEvent.click(
      await screen.findByRole("button", { name: "Manage division membership for bob" }),
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Remove membership" }),
    );
    await waitFor(() =>
      expect(runnersApi.removeMemberFromOrganization).toHaveBeenCalledWith("engineering", "bob"),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  } finally {
    confirm.mockRestore();
  }
});
