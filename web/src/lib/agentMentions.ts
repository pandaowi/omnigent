/** Explicit composer delegation layered over the existing child-session API. */
import { nativeCodingAgentForAgentName } from "./nativeCodingAgents";
import { randomUUID } from "./randomUUID";
import { authenticatedFetch } from "@/lib/identity";
import { apiErrorFromResponse, createSession, postEvent, ApiError } from "@/lib/sessionsApi";
import {
  AGENT_ASSISTANCE_DISPATCH_NOTICE,
  sessionMentionMarker,
  replaceSentMentions,
  type SessionMention,
} from "@/lib/composerMentions";

export const AGENT_MENTION_PREFIX = "agent:";
export function isAgentMention(mention: SessionMention): boolean {
  return mention.id.startsWith(AGENT_MENTION_PREFIX);
}

interface MentionAgent {
  id: string;
  name: string;
  display_name?: string | null;
  description?: string | null;
  instructions?: string | null;
  avatar?: string | null;
  harness?: string | null;
  model?: string | null;
  bundle_digest?: string | null;
  division_shared?: boolean;
  source?: "My agent" | "Assigned" | "Server";
}

export function isMentionableAgent(agent: MentionAgent): boolean {
  const text = `${agent.instructions || ""}\n${agent.description || ""}`;
  return (
    !nativeCodingAgentForAgentName(agent.name) &&
    !agent.name.toLowerCase().includes("team") &&
    !/## Team Members & Responsibilities|### Role \d+:|multi-role agent team/i.test(text)
  );
}

export async function fetchMentionAgents(signal: AbortSignal): Promise<MentionAgent[]> {
  const catalogs = await Promise.all(
    ["user", "server"].map(async (scope) => {
      const agents: MentionAgent[] = [];
      const readPage = async (after?: string): Promise<void> => {
        const params = new URLSearchParams({ limit: "100" });
        if (scope === "user") params.set("scope", "user");
        if (after) params.set("after", after);
        const response = await authenticatedFetch(`/v1/agents?${params}`, { signal });
        if (!response.ok) throw await apiErrorFromResponse(response);
        const page = await response.json();
        agents.push(
          ...[...page.data, ...(page.shared_agents || [])].map((agent: MentionAgent) => ({
            ...agent,
            source: agent.division_shared
              ? ("Assigned" as const)
              : scope === "user"
                ? ("My agent" as const)
                : ("Server" as const),
          })),
        );
        if (!page.has_more || signal.aborted) return;
        if (!page.last_id || page.last_id === after)
          throw new Error("Agent catalog cursor did not advance");
        return readPage(page.last_id);
      };
      await readPage();
      return agents;
    }),
  );
  const unique = new Map<string, MentionAgent>();
  for (const agent of catalogs.flat().filter(isMentionableAgent)) {
    const key = agent.bundle_digest ? `${agent.name}:${agent.bundle_digest}` : agent.id;
    if (!unique.has(key)) unique.set(key, agent);
  }
  return [...unique.values()];
}

/** Registered-agent tags that still need a real child session after parent creation. */
export function pendingAgentMentions(text: string): SessionMention[] {
  const mentions = new Map<string, SessionMention>();
  replaceSentMentions(text, (mention) => {
    if (mention.kind === "session" && isAgentMention(mention)) mentions.set(mention.id, mention);
    return "";
  });
  return [...mentions.values()];
}

interface DispatchRecord {
  childId?: string;
  stableId: string;
  uncertain: boolean;
  submitted: boolean;
}
export type AgentMentionDispatches = Map<string, DispatchRecord>;

export async function dispatchAgentMentions(
  parentId: string,
  text: string,
  mentions: readonly SessionMention[],
  records: AgentMentionDispatches,
): Promise<string> {
  let result = text;
  let taskText = text;
  for (const target of mentions.filter(isAgentMention))
    taskText = taskText.replaceAll(sessionMentionMarker(target), `@${target.title}`);
  await mentions.filter(isAgentMention).reduce(async (previous, mention) => {
    await previous;
    const key = JSON.stringify([parentId, mention.id, text]);
    let record = records.get(key);
    if (!record) {
      record = {
        stableId: randomUUID().replace(/-/g, ""),
        uncertain: false,
        submitted: false,
      };
      records.set(key, record);
    }
    if (record.uncertain)
      throw new Error(
        "Agent creation could not be confirmed. Check this chat’s Agents panel before submitting again.",
      );
    if (!record.childId) {
      record.uncertain = true;
      try {
        const child = await createSession(mention.id.slice(AGENT_MENTION_PREFIX.length), [], {
          parentSessionId: parentId,
          subAgentName: null,
          title: `ui:${mention.title.slice(0, 120)}:Mention assistance ${record.stableId}`,
          labels: {
            "omnigent.agent_mention": "true",
            "omnigent.agent_mention_name": mention.title,
            ...(mention.avatar ? { "omnigent.agent_mention_avatar": mention.avatar } : {}),
          },
        });
        record.childId = child.id;
        record.uncertain = false;
      } catch (error) {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500)
          records.delete(key);
        throw error;
      }
    }
    if (!record.submitted) {
      const delivery = await postEvent(record.childId, {
        type: "message",
        data: {
          role: "user",
          stable_id: record.stableId,
          content: [
            {
              type: "input_text",
              text: `You were explicitly invited to assist parent session ${parentId}. Work on the request below using your specialization. Read the parent session with sys_session_get_history if you need more context. Return your result and any blockers; completion is delivered to the parent.\n\n${taskText}`,
            },
          ],
        },
      });
      if (delivery.denied)
        throw new Error(
          "The agent request was denied by policy. Check the child session for details.",
        );
      record.submitted = true;
    }
    const childMention = { ...mention, id: record.childId, isSubagent: true };
    result = result.replaceAll(sessionMentionMarker(mention), sessionMentionMarker(childMention));
  }, Promise.resolve());
  return `${result}\n\n${AGENT_ASSISTANCE_DISPATCH_NOTICE}`;
}
