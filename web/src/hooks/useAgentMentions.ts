import { useEffect, useState } from "react";
import { AGENT_MENTION_PREFIX, fetchMentionAgents } from "@/lib/agentMentions";
import type { SessionMention } from "@/lib/composerMentions";

export function useAgentMentions(query: string | null, currentAgentId?: string | null) {
  const enabled = query !== null && !query.includes("/");
  const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof fetchMentionAgents>>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    fetchMentionAgents(controller.signal)
      .then((agents) => {
        if (!controller.signal.aborted) setCatalog(agents);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCatalog([]);
          setError(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [enabled]);
  const entries: SessionMention[] = enabled
    ? catalog
        .filter(
          (agent) =>
            agent.id !== currentAgentId &&
            `${agent.display_name || agent.name} ${agent.description || ""}`
              .toLowerCase()
              .includes((query || "").toLowerCase()),
        )
        .map((agent) => ({
          id: AGENT_MENTION_PREFIX + agent.id,
          title: agent.display_name?.trim() || agent.name,
          isSubagent: false,
          avatar: agent.avatar || undefined,
          subtitle: [agent.source, agent.harness, agent.model].filter(Boolean).join(" · "),
        }))
    : [];
  return { entries, loading: enabled && loading, error: enabled && error };
}
