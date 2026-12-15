import {
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { Agent } from "./useAgents";
import { authenticatedFetch } from "@/lib/identity";
import { apiErrorFromResponse } from "@/lib/sessionsApi";
import { buildAgentBundle, type AgentBundleInput } from "@/lib/agentBundle";
import {
  getAgentConfig,
  patchAgentConfig,
  type AgentConfigPatch,
  installAgentBundle,
  saveAgentSquad,
} from "@/lib/agentsApi";

export interface ManagedAgent extends Agent {
  harness: string | null;
  model?: string | null;
  host_id?: string | null;
  version: number;
  created_at: number;
  updated_at: number | null;
  builtin: boolean;
  skills: { name: string; description: string }[];
}

interface ManagedAgentDetail extends ManagedAgent {
  user_owned?: boolean;
}

interface AgentPage {
  data: ManagedAgent[];
  shared_agents?: ManagedAgent[];
  has_more: boolean;
  last_id: string | null;
}

/** Management keeps every ID, including same-name agents omitted by the picker. */
export function useCustomAgents(scope: "server" | "user", enabled: boolean) {
  return useInfiniteQuery({
    queryKey: ["settings-agents", scope],
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam, signal }): Promise<AgentPage> => {
      const params = new URLSearchParams({ limit: "50" });
      if (scope === "user") params.set("scope", scope);
      if (pageParam) params.set("after", pageParam);
      const res = await authenticatedFetch(`/v1/agents?${params}`, { signal });
      if (!res.ok) throw await apiErrorFromResponse(res);
      const page: AgentPage = await res.json();
      return scope === "server"
        ? { ...page, data: [...page.data, ...(page.shared_agents ?? [])] }
        : page;
    },
    getNextPageParam: (page) => (page.has_more ? page.last_id : undefined),
    enabled,
  });
}

function customAgentQuery(id: string | undefined) {
  return {
    queryKey: ["settings-agents", "detail", id],
    queryFn: async ({ signal }: { signal: AbortSignal }): Promise<ManagedAgentDetail | null> => {
      const res = await authenticatedFetch(`/v1/agents/${encodeURIComponent(id!)}`, { signal });
      if (res.status === 404) return null;
      if (!res.ok) throw await apiErrorFromResponse(res);
      return res.json();
    },
    retry: false as const,
  };
}

export function useCustomAgent(id: string | undefined, enabled: boolean) {
  return useQuery({ ...customAgentQuery(id), enabled: enabled && id !== undefined });
}

/** Resolve squad source IDs without scanning the agent catalog. */
export function useSquadAgents(ids: string[]) {
  return useQueries({ queries: ids.map((id) => customAgentQuery(id)) });
}

export function useSaveCustomAgent() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: AgentBundleInput) =>
      input.squad
        ? saveAgentSquad(
            {
              name: input.name,
              display_name: input.displayName || input.name,
              avatar: input.avatar,
              description: input.description,
              leader_id: input.squad.leaderId,
              member_ids: input.squad.memberIds,
              agent_id: input.squad.agentId,
            },
            input.squad.etag,
          )
        : installAgentBundle(await buildAgentBundle(input)),
    onSuccess: () => refreshAgents(client),
  });
}

export function useDeleteCustomAgent() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, force }: { id: string; force: boolean }): Promise<string | null> => {
      const res = await authenticatedFetch(
        `/v1/agents/${encodeURIComponent(id)}${force ? "?force=true" : ""}`,
        { method: "DELETE" },
      );
      if (res.status === 409) {
        const body = await res
          .clone()
          .json()
          .catch(() => null);
        if (body?.error?.code === "agent_in_use" && typeof body.sessions_in_use === "string") {
          return body.sessions_in_use;
        }
      }
      if (!res.ok) throw await apiErrorFromResponse(res);
      return null;
    },
    onSuccess: (inUse) => {
      if (inUse === null) refreshAgents(client);
    },
  });
}

function refreshAgents(client: ReturnType<typeof useQueryClient>) {
  for (const key of [
    "settings-agents",
    "available-agents-user",
    "available-agents-catalog",
    "available-agents",
    "available-agent-by-id",
    "session-agent",
    "conversations",
  ]) {
    void client.invalidateQueries({ queryKey: [key] });
  }
}

export function useCustomAgentConfig(id: string, enabled = true) {
  return useQuery({
    queryKey: ["settings-agents", "config", id],
    enabled,
    queryFn: ({ signal }) => getAgentConfig(id, signal),
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function usePatchCustomAgent(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ etag, patch }: { etag: string | null; patch: AgentConfigPatch }) =>
      patchAgentConfig(id, etag, patch),
    retry: false,
    gcTime: 0,
    onSuccess: () => refreshAgents(client),
  });
}
