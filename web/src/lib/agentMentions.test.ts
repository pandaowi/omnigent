import type * as SessionsApi from "./sessionsApi";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { authenticatedFetch } from "./identity";
import { createSession, postEvent, ApiError } from "./sessionsApi";
import { sessionMentionMarker, SESSION_MENTION_HINT } from "./composerMentions";
import {
  dispatchAgentMentions,
  fetchMentionAgents,
  isMentionableAgent,
  pendingAgentMentions,
  type AgentMentionDispatches,
} from "./agentMentions";

vi.mock("./identity", () => ({ authenticatedFetch: vi.fn() }));
vi.mock("./sessionsApi", async (original) => ({
  ...(await original<typeof SessionsApi>()),
  createSession: vi.fn(),
  postEvent: vi.fn(),
}));
afterEach(() => vi.unstubAllGlobals());

const target = { id: "agent:reviewer", title: "Reviewer", isSubagent: false };
const message = `${sessionMentionMarker(target)} review this change`;
beforeEach(() => {
  vi.mocked(authenticatedFetch).mockReset();
  vi.mocked(createSession)
    .mockReset()
    .mockResolvedValue({ id: "child" } as Awaited<ReturnType<typeof createSession>>);
  vi.mocked(postEvent).mockReset().mockResolvedValue({ queued: true });
});
it("filters teams by name and structured role instructions", () => {
  expect(isMentionableAgent({ id: "a", name: "reviewer" })).toBe(true);
  expect(isMentionableAgent({ id: "a", name: "engineering-team" })).toBe(false);
  expect(
    isMentionableAgent({ id: "a", name: "delivery", instructions: "### Role 1: Leader" }),
  ).toBe(false);
});
it("reads paginated owned and shared catalogs without duplicating entries", async () => {
  vi.mocked(authenticatedFetch).mockImplementation(async (input) => {
    const url = new URL(String(input), "https://example.test");
    const data = url.searchParams.has("after")
      ? [{ id: "second", name: "designer" }]
      : url.searchParams.has("scope")
        ? [{ id: "first", name: "reviewer" }]
        : [{ id: "team", name: "agent-team" }];
    return new Response(
      JSON.stringify({
        data,
        shared_agents: [{ id: "shared", name: "analyst" }],
        has_more: url.searchParams.has("scope") && !url.searchParams.has("after"),
        last_id: "first",
      }),
    );
  });
  const agents = await fetchMentionAgents(new AbortController().signal);
  expect(agents.map((agent) => agent.id).sort()).toEqual(["first", "second", "shared"]);
});
it("creates and starts a child once, then supplies its real session reference", async () => {
  const records: AgentMentionDispatches = new Map();
  const result = await dispatchAgentMentions("parent", message, [target], records);
  expect(createSession).toHaveBeenCalledWith(
    "reviewer",
    [],
    expect.objectContaining({
      parentSessionId: "parent",
      subAgentName: null,
      labels: expect.objectContaining({ "omnigent.agent_mention_name": "Reviewer" }),
    }),
  );
  expect(result).toContain("id=child subagent=yes");
  expect(result).not.toContain("id=agent:reviewer");
  expect(vi.mocked(postEvent).mock.calls[0][1]).toMatchObject({
    type: "message",
    data: { stable_id: expect.any(String) },
  });
  await dispatchAgentMentions("parent", message, [target], records);
  expect(createSession).toHaveBeenCalledTimes(1);
  expect(postEvent).toHaveBeenCalledTimes(1);
});
it("retries uncertain message delivery using the same child and stable event id", async () => {
  vi.mocked(postEvent).mockRejectedValueOnce(new Error("Lost response"));
  const records: AgentMentionDispatches = new Map();
  await expect(dispatchAgentMentions("parent", message, [target], records)).rejects.toThrow(
    "Lost response",
  );
  await dispatchAgentMentions("parent", message, [target], records);
  expect(createSession).toHaveBeenCalledTimes(1);
  expect(vi.mocked(postEvent).mock.calls[0][1]).toEqual(vi.mocked(postEvent).mock.calls[1][1]);
});
it("does not recreate a child after an uncertain create response", async () => {
  vi.mocked(createSession).mockRejectedValueOnce(new Error("Disconnected"));
  const records: AgentMentionDispatches = new Map();
  await expect(dispatchAgentMentions("parent", message, [target], records)).rejects.toThrow();
  await expect(dispatchAgentMentions("parent", message, [target], records)).rejects.toThrow(
    "could not be confirmed",
  );
  expect(createSession).toHaveBeenCalledTimes(1);
});
it("allows a denied create to be explicitly retried after access is corrected", async () => {
  vi.mocked(createSession).mockRejectedValueOnce(new ApiError("Forbidden", 403, "forbidden"));
  const records: AgentMentionDispatches = new Map();
  await expect(dispatchAgentMentions("parent", message, [target], records)).rejects.toThrow();
  await dispatchAgentMentions("parent", message, [target], records);
  expect(createSession).toHaveBeenCalledTimes(2);
});

it("does not report assistance as dispatched when the message policy denied it", async () => {
  vi.mocked(postEvent).mockResolvedValueOnce({ queued: false, denied: true });
  await expect(dispatchAgentMentions("parent", message, [target], new Map())).rejects.toThrow(
    "denied",
  );
});

it("dispatches agent assistance on HTTP origins without crypto.randomUUID", async () => {
  const getRandomValues = globalThis.crypto.getRandomValues.bind(globalThis.crypto);
  vi.stubGlobal("crypto", { getRandomValues });
  const records: AgentMentionDispatches = new Map();
  await dispatchAgentMentions("parent", message, [target], records);
  const event = vi.mocked(postEvent).mock.calls[0][1];
  expect(event).toMatchObject({ data: { stable_id: expect.stringMatching(/^[a-f0-9]{32}$/) } });
  await dispatchAgentMentions("parent", message, [target], records);
  expect(createSession).toHaveBeenCalledTimes(1);
  expect(postEvent).toHaveBeenCalledTimes(1);
});

it("gives repeated assignments unique child titles while retries keep their existing child", async () => {
  const titles = new Set<string>();
  vi.mocked(createSession).mockImplementation(async (_agent, _tags, options) => {
    const title = options?.title || "";
    if (titles.has(title)) throw new ApiError("Child title already exists", 409, "conflict");
    titles.add(title);
    return { id: `child-${titles.size}` } as Awaited<ReturnType<typeof createSession>>;
  });
  await dispatchAgentMentions("parent", message, [target], new Map());
  const second: AgentMentionDispatches = new Map();
  await dispatchAgentMentions("parent", message, [target], second);
  await dispatchAgentMentions("parent", message, [target], second);
  expect(titles.size).toBe(2);
  expect(createSession).toHaveBeenCalledTimes(2);
  expect(postEvent).toHaveBeenCalledTimes(2);
});

it("collapses identical agent copies while retaining different versions and preferring owned entries", async () => {
  vi.mocked(authenticatedFetch).mockImplementation(async (input) => {
    const owned = new URL(String(input), "https://example.test").searchParams.has("scope");
    const agents = owned
      ? [
          { id: "mine", name: "leader", display_name: "Leader", bundle_digest: "same-bundle" },
          { id: "copy", name: "leader", display_name: "Leader", bundle_digest: "same-bundle" },
        ]
      : [
          {
            id: "shared",
            name: "leader",
            display_name: "Leader",
            bundle_digest: "same-bundle",
            division_shared: true,
          },
          {
            id: "different",
            name: "leader",
            display_name: "Leader",
            bundle_digest: "other-bundle",
          },
          { id: "native", name: "codex-native-ui" },
        ];
    return new Response(JSON.stringify({ data: agents, has_more: false }));
  });
  const agents = await fetchMentionAgents(new AbortController().signal);
  expect(agents.map((agent) => agent.id)).toEqual(["mine", "different"]);
  expect(agents[0].source).toBe("My agent");
});

it("finds unique registered-agent tags but never dispatches literal text or existing sessions", () => {
  expect(pendingAgentMentions(message)).toEqual([]);
  expect(pendingAgentMentions(`${message}\n\n${SESSION_MENTION_HINT}`)).toEqual([
    { kind: "session", ...target },
  ]);
  const tagged = `${message} ${sessionMentionMarker(target)} [Session: "Existing" id=child subagent=yes]\n\n${SESSION_MENTION_HINT}`;
  expect(pendingAgentMentions(tagged)).toHaveLength(1);
});
