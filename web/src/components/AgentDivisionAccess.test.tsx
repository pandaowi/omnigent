import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AgentDivisionAccess } from "./AgentDivisionAccess";

const mocks = vi.hoisted(() => ({ admin: true, fetch: vi.fn(), users: vi.fn() }));
vi.mock("@/hooks/useIsAdmin", () => ({ useIsAdmin: () => mocks.admin }));
vi.mock("@/lib/accountsApi", () => ({ listUsers: mocks.users }));
vi.mock("@/lib/identity", () => ({ authenticatedFetch: mocks.fetch }));

beforeEach(() => {
  mocks.admin = true;
  mocks.fetch.mockReset();
  mocks.users.mockResolvedValue([{ id: "member@example.test" }]);
  mocks.fetch.mockImplementation(async (url: string, init?: RequestInit) => {
    const body =
      url === "/v1/organizations"
        ? { organizations: [{ id: "engineering", name: "Engineering" }] }
        : { division_ids: init?.method === "PUT" ? ["engineering"] : [] };
    return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
  });
});
afterEach(cleanup);

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AgentDivisionAccess agentId="squad" />
    </QueryClientProvider>,
  );
}

it("publishes the selected division and closes only after saving", async () => {
  mount();
  fireEvent.click(screen.getByRole("button", { name: "Assign divisions" }));
  fireEvent.click(await screen.findByRole("checkbox", { name: "Engineering" }));
  fireEvent.click(screen.getByRole("button", { name: "Save access" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(mocks.fetch).toHaveBeenCalledWith(
    "/v1/agents/squad/divisions",
    expect.objectContaining({
      method: "PUT",
      body: JSON.stringify({ division_ids: ["engineering"] }),
    }),
  );
});

it("does not expose publishing controls or fetch policies to members", () => {
  mocks.admin = false;
  mount();
  expect(screen.queryByRole("button")).toBeNull();
  expect(mocks.fetch).not.toHaveBeenCalled();
});

it("disables saving when division lookup fails", async () => {
  mocks.fetch.mockRejectedValue(new Error("Unavailable"));
  mount();
  fireEvent.click(screen.getByRole("button", { name: "Assign divisions" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not load division access");
  expect(screen.getByRole("button", { name: "Save access" })).toBeDisabled();
});

it("assigns users independently of division membership", async () => {
  mocks.fetch.mockImplementation(
    async (_url: string, init?: RequestInit) =>
      new Response(
        JSON.stringify({ user_ids: init?.method === "PUT" ? ["member@example.test"] : [] }),
      ),
  );
  mount();
  fireEvent.click(screen.getByRole("button", { name: "Assign users" }));
  fireEvent.click(await screen.findByRole("checkbox", { name: "member@example.test" }));
  fireEvent.click(screen.getByRole("button", { name: "Save access" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(mocks.fetch).toHaveBeenCalledWith(
    "/v1/agents/squad/users",
    expect.objectContaining({
      method: "PUT",
      body: JSON.stringify({ user_ids: ["member@example.test"] }),
    }),
  );
});
