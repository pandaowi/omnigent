import { useEffect, useMemo, useState } from "react";
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  SearchIcon,
  UserPlusIcon,
  XIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AgentAvatar, AvatarPickerButton } from "@/components/AgentAvatar";
import { ComposerAgentIcon } from "@/components/ComposerAgentIcon";
import { parseTeamRoles } from "@/components/TeamCompositionCard";
import { useBrainHarnessLabels, useAcpHarnessIds } from "@/lib/agentLabels";
import { nativeCodingAgentForAgentName } from "@/lib/nativeCodingAgents";
import { isAcpHarnessAgent } from "@/lib/agentGrouping";
import type { AgentBundleInput } from "@/lib/agentBundle";
import { useCustomAgents, type ManagedAgent } from "@/hooks/useCustomAgents";
import { cn } from "@/lib/utils";
import { toAgentIdentifier } from "@/lib/agentIdentity";

const EMPTY_MEMBER_NAMES: string[] = [];
const AGENT_NAME_PATTERN = /^[a-zA-Z0-9_-]+$/;

function isTeamAgent(a: ManagedAgent): boolean {
  if (a.name === "agent-team") return true;
  if (a.name.toLowerCase().includes("team")) return true;
  if (a.description?.toLowerCase().includes("multi-role agent team")) return true;
  if (
    a.instructions &&
    (a.instructions.includes("## Team Members & Responsibilities") ||
      a.instructions.includes("### Role 1:"))
  ) {
    return true;
  }
  if (parseTeamRoles(a.instructions, a.description)) return true;
  return false;
}

export interface CreateTeamPageProps {
  initialIdentifier?: string;
  initialDisplayName?: string;
  initialAvatar?: string;
  initialDescription?: string;
  initialLeaderName?: string;
  initialMemberNames?: string[];
  initialHarness?: string;
  initialModel?: string;
  initialHostId?: string;
  isEditMode?: boolean;
  onCancel: () => void;
  onSave: (input: AgentBundleInput) => Promise<void>;
}

export function CreateTeamPage({
  initialIdentifier = "",
  initialDisplayName = "",
  initialAvatar = "",
  initialDescription = "",
  initialLeaderName = "",
  initialMemberNames = EMPTY_MEMBER_NAMES,
  initialHarness = "codex",
  initialModel = "",
  initialHostId = "",
  isEditMode = false,
  onCancel,
  onSave,
}: CreateTeamPageProps) {
  const userAgentsQuery = useCustomAgents("user", true);
  const brainLabels = useBrainHarnessLabels();
  const acpHarnesses = useAcpHarnessIds(true);

  const [avatar, setAvatar] = useState(initialAvatar);
  const [displayName, setDisplayName] = useState(initialDisplayName || initialIdentifier || "");
  const [description, setDescription] = useState(initialDescription);

  const [leaderId, setLeaderId] = useState<string>(initialLeaderName);
  const [memberIds, setMemberIds] = useState<string[]>(initialMemberNames);

  const [leaderMenuOpen, setLeaderMenuOpen] = useState(false);
  const [leaderSearch, setLeaderSearch] = useState("");
  const [memberMenuOpen, setMemberMenuOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const availableAgents = useMemo(() => {
    const userAgents = userAgentsQuery.data?.pages.flatMap((p) => p.data) ?? [];
    return userAgents.filter(
      (agent) =>
        !isTeamAgent(agent) &&
        !nativeCodingAgentForAgentName(agent.name) &&
        !isAcpHarnessAgent({
          harness: agent.harness,
          acpHarness: acpHarnesses.has(agent.harness ?? "") || undefined,
        }),
    );
  }, [userAgentsQuery.data, acpHarnesses]);

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = userAgentsQuery;
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const leaderAgent = useMemo(
    () =>
      availableAgents.find(
        (a) => a.id === leaderId || a.name === leaderId || a.display_name === leaderId,
      ) ?? null,
    [availableAgents, leaderId],
  );

  const memberAgents = useMemo(
    () =>
      memberIds
        .map((id) =>
          availableAgents.find((a) => a.id === id || a.name === id || a.display_name === id),
        )
        .filter((a): a is ManagedAgent => Boolean(a)),
    [availableAgents, memberIds],
  );

  const filteredLeaderOptions = useMemo(() => {
    const q = leaderSearch.trim().toLowerCase();
    if (!q) return availableAgents;
    return availableAgents.filter((a) =>
      `${a.display_name ?? ""} ${a.name} ${a.description ?? ""}`.toLowerCase().includes(q),
    );
  }, [availableAgents, leaderSearch]);

  const filteredMemberOptions = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return availableAgents.filter((a) => {
      if (leaderAgent && a.id === leaderAgent.id) return false;
      if (!q) return true;
      return `${a.display_name ?? ""} ${a.name} ${a.description ?? ""}`.toLowerCase().includes(q);
    });
  }, [availableAgents, leaderAgent, memberSearch]);

  const identifierTrimmed = isEditMode
    ? initialIdentifier
    : toAgentIdentifier(displayName) || "squad";
  const canSubmit =
    displayName.trim().length > 0 &&
    AGENT_NAME_PATTERN.test(identifierTrimmed) &&
    Boolean(leaderAgent) &&
    memberAgents.length === memberIds.length &&
    !saving;

  async function handleSubmit() {
    if (!canSubmit) return;
    setSaving(true);
    setError(null);
    try {
      await onSave({
        name: identifierTrimmed,
        displayName: displayName.trim() || undefined,
        avatar: avatar || undefined,
        description:
          description.trim() ||
          `Multi-role Agent Team (${[leaderAgent, ...memberAgents]
            .filter(Boolean)
            .map((a) => a!.display_name?.trim() || a!.name)
            .join(", ")})`,
        harness: leaderAgent?.harness || initialHarness,
        model: (leaderAgent as { model?: string } | null)?.model || initialModel || "default",
        hostId: (leaderAgent as { host_id?: string } | null)?.host_id || initialHostId || undefined,
        squad: { leaderId: leaderAgent!.id, memberIds: memberAgents.map((member) => member.id) },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save squad.");
    } finally {
      setSaving(false);
    }
  }

  const leaderLabel = leaderAgent ? leaderAgent.display_name?.trim() || leaderAgent.name : null;

  return (
    <div className="flex flex-1 flex-col min-h-full bg-background">
      {/* Charcoal UI .ui-header */}
      <header className="sticky top-0 z-20 border-b border-border bg-background shrink-0">
        <div className="flex items-center justify-between gap-4 px-6 py-3 border-b border-border/60">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
            <button
              type="button"
              onClick={onCancel}
              className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              Agents &amp; Teams
            </button>
            <ChevronRightIcon className="size-3.5 text-muted-foreground/60 shrink-0" aria-hidden />
            <span className="font-medium text-foreground truncate">
              {isEditMode ? `Edit Squad: ${displayName || initialIdentifier}` : "Create Squad"}
            </span>
          </nav>
          <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
        </div>

        <div className="flex items-center gap-4 px-6 py-4">
          <AvatarPickerButton value={avatar} onChange={setAvatar} isTeam disabled={saving} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-semibold text-foreground truncate">
                {displayName.trim() || (isEditMode ? initialIdentifier : "New Agent Squad")}
              </h1>
              <span className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                Squad
              </span>
            </div>
            <p className="text-xs text-muted-foreground truncate mt-0.5">
              {description.trim() ||
                (leaderLabel
                  ? `Leader: ${leaderLabel}${memberAgents.length > 0 ? ` · ${memberAgents.length} additional ${memberAgents.length === 1 ? "member" : "members"}` : ""}`
                  : "Assign a leader and optional members from your own registered agents.")}
            </p>
          </div>
        </div>
      </header>

      {/* Charcoal UI .ui-form with .ui-card & .ui-field sections */}
      <div className="flex-1 overflow-y-auto px-6 py-7 sm:px-8">
        <div className="mx-auto max-w-[740px] space-y-7">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
            >
              {error}
            </div>
          )}

          {userAgentsQuery.isError && (
            <p role="alert" className="text-xs text-destructive">
              Could not load registered agents. Reopen this page to retry.
            </p>
          )}
          {isEditMode &&
            ((!leaderAgent && initialLeaderName) || memberAgents.length !== memberIds.length) && (
              <p role="alert" className="text-xs text-destructive">
                Some existing roles are not registered single agents. Select a registered leader and
                replace unresolved members before saving. Existing roles:{" "}
                {[initialLeaderName, ...initialMemberNames].filter(Boolean).join(", ")}.
                <Button
                  type="button"
                  variant="link"
                  onClick={() => setMemberIds(memberAgents.map((member) => member.id))}
                >
                  Keep only resolved members
                </Button>
              </p>
            )}
          {/* Section 1: Squad Identity */}
          <section className="space-y-2">
            <h2 className="text-xs font-medium text-muted-foreground">Identity</h2>
            <div className="rounded-[10px] border border-border bg-card/40 divide-y divide-border">
              <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] items-start gap-2 sm:gap-6 p-4">
                <div>
                  <label
                    htmlFor="squad-display-name"
                    className="block text-xs font-medium text-foreground sm:pt-1.5"
                  >
                    Squad name <span className="text-destructive">*</span>
                  </label>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Shown in Agents &amp; Teams and Agent Chat.
                  </p>
                </div>
                <div className="space-y-1">
                  <Input
                    id="squad-display-name"
                    placeholder="e.g. Frontend Team"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    disabled={saving}
                    className="h-8 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] items-start gap-2 sm:gap-6 p-4">
                <div>
                  <label
                    htmlFor="squad-description"
                    className="block text-xs font-medium text-foreground sm:pt-1.5"
                  >
                    Description
                  </label>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Brief summary of what this squad handles.
                  </p>
                </div>
                <div className="space-y-1">
                  <Textarea
                    id="squad-description"
                    rows={2}
                    maxLength={255}
                    placeholder="Describe what this squad is responsible for..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={saving}
                    className="text-xs resize-none min-h-[58px]"
                  />
                  <div className="flex justify-end text-[11px] text-muted-foreground tabular-nums">
                    {description.length} / 255
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Squad Assignment */}
          <section className="space-y-2">
            <h2 className="text-xs font-medium text-muted-foreground">Squad Assignment</h2>
            <div className="rounded-[10px] border border-border bg-card/40 divide-y divide-border">
              {/* Leader Agent */}
              <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] items-start gap-2 sm:gap-6 p-4">
                <div>
                  <span className="block text-xs font-medium text-foreground sm:pt-1">
                    Leader Agent <span className="text-destructive">*</span>
                  </span>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Receives tasks assigned to this squad and coordinates execution.
                  </p>
                </div>

                <div className="relative space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMemberMenuOpen(false);
                      setLeaderMenuOpen((v) => !v);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-md border border-border bg-background/60 px-3 py-2 text-xs hover:bg-muted/40 transition-colors cursor-pointer"
                  >
                    {leaderAgent ? (
                      <span className="flex items-center gap-2.5 min-w-0">
                        <AgentAvatar
                          avatar={leaderAgent.avatar}
                          className="size-4 text-foreground"
                        />
                        <span className="font-medium text-foreground truncate">
                          {leaderAgent.display_name?.trim() || leaderAgent.name}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground truncate">
                          <ComposerAgentIcon
                            agent={{
                              name: leaderAgent.harness ?? leaderAgent.name,
                              harness: leaderAgent.harness,
                            }}
                            className="size-3 shrink-0"
                          />
                          <span>
                            {brainLabels[leaderAgent.harness ?? ""] ??
                              leaderAgent.harness ??
                              "Default"}
                          </span>
                          {leaderAgent.model && (
                            <span className="font-mono opacity-80">· {leaderAgent.model}</span>
                          )}
                        </span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <UserPlusIcon className="size-3.5" />
                        <span>Select a leader agent</span>
                      </span>
                    )}
                    <ChevronDownIcon className="size-3.5 text-muted-foreground shrink-0" />
                  </button>

                  {leaderMenuOpen && (
                    <div className="rounded-[10px] border border-border bg-card shadow-xl overflow-hidden">
                      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                        <SearchIcon className="size-3.5 text-muted-foreground shrink-0" />
                        <input
                          type="search"
                          placeholder="Search agents..."
                          value={leaderSearch}
                          onChange={(e) => setLeaderSearch(e.target.value)}
                          autoFocus
                          className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground/60"
                        />
                      </div>
                      <div className="max-h-52 overflow-y-auto p-1.5">
                        <div className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                          My Agents
                        </div>
                        {filteredLeaderOptions.length === 0 ? (
                          <p className="px-2 py-3 text-xs text-muted-foreground">
                            No agents found.
                          </p>
                        ) : (
                          filteredLeaderOptions.map((ag) => {
                            const active = leaderAgent?.id === ag.id;
                            return (
                              <button
                                key={ag.id}
                                type="button"
                                onClick={() => {
                                  setLeaderId(ag.id);
                                  setMemberIds((prev) =>
                                    prev.filter((id) => id !== ag.id && id !== ag.name),
                                  );
                                  setLeaderMenuOpen(false);
                                  setLeaderSearch("");
                                }}
                                className={cn(
                                  "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs hover:bg-muted/60 cursor-pointer",
                                  active && "bg-muted",
                                )}
                              >
                                <span className="flex items-center gap-2.5 min-w-0">
                                  <span className="relative flex size-5 items-center justify-center shrink-0">
                                    <AgentAvatar avatar={ag.avatar} className="size-4" />
                                    <span className="absolute -bottom-0.5 -right-0.5 size-1.5 rounded-full bg-emerald-500" />
                                  </span>
                                  <span className="min-w-0">
                                    <span className="block font-medium text-foreground truncate">
                                      {ag.display_name?.trim() || ag.name}
                                    </span>
                                    <span className="flex items-center gap-1 text-[10px] text-muted-foreground truncate">
                                      <ComposerAgentIcon
                                        agent={{ name: ag.harness ?? ag.name, harness: ag.harness }}
                                        className="size-2.5 shrink-0"
                                      />
                                      <span>
                                        {brainLabels[ag.harness ?? ""] ?? ag.harness ?? "Default"}
                                      </span>
                                      {ag.model && <span className="font-mono">· {ag.model}</span>}
                                    </span>
                                  </span>
                                </span>
                                {active && <CheckIcon className="size-3.5 text-primary shrink-0" />}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Additional Members */}
              <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] items-start gap-2 sm:gap-6 p-4">
                <div>
                  <span className="block text-xs font-medium text-foreground sm:pt-1">
                    Additional Members{" "}
                    <span className="font-normal text-muted-foreground">(optional)</span>
                  </span>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    The leader can delegate subtasks to these members.
                  </p>
                </div>

                <div className="relative space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLeaderMenuOpen(false);
                      setMemberMenuOpen((v) => !v);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-md border border-border bg-background/60 px-3 py-2 text-xs text-muted-foreground hover:bg-muted/40 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <UserPlusIcon className="size-3.5" />
                      <span>
                        {memberAgents.length > 0
                          ? `${memberAgents.length} ${memberAgents.length === 1 ? "member" : "members"} selected`
                          : "Add agents to this squad"}
                      </span>
                    </span>
                    <ChevronDownIcon className="size-3.5 shrink-0" />
                  </button>

                  {memberAgents.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {memberAgents.map((ag) => (
                        <span
                          key={ag.id}
                          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground"
                        >
                          <AgentAvatar avatar={ag.avatar} className="size-3.5" />
                          <span className="font-medium">{ag.display_name?.trim() || ag.name}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${ag.display_name || ag.name}`}
                            onClick={() =>
                              setMemberIds((prev) =>
                                prev.filter((id) => id !== ag.id && id !== ag.name),
                              )
                            }
                            className="text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            <XIcon className="size-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {memberMenuOpen && (
                    <div className="rounded-[10px] border border-border bg-card shadow-xl overflow-hidden">
                      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                        <SearchIcon className="size-3.5 text-muted-foreground shrink-0" />
                        <input
                          type="search"
                          placeholder="Search agents..."
                          value={memberSearch}
                          onChange={(e) => setMemberSearch(e.target.value)}
                          autoFocus
                          className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground/60"
                        />
                      </div>
                      <div className="max-h-52 overflow-y-auto p-1.5">
                        <div className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                          My Agents
                        </div>
                        {filteredMemberOptions.length === 0 ? (
                          <p className="px-2 py-3 text-xs text-muted-foreground">
                            No other agents available.
                          </p>
                        ) : (
                          filteredMemberOptions.map((ag) => {
                            const selected =
                              memberIds.includes(ag.id) || memberIds.includes(ag.name);
                            return (
                              <button
                                key={ag.id}
                                type="button"
                                onClick={() => {
                                  setMemberIds((prev) =>
                                    selected
                                      ? prev.filter((id) => id !== ag.id && id !== ag.name)
                                      : [...prev, ag.id],
                                  );
                                }}
                                className={cn(
                                  "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs hover:bg-muted/60 cursor-pointer",
                                  selected && "bg-muted",
                                )}
                              >
                                <span className="flex items-center gap-2.5 min-w-0">
                                  <span className="relative flex size-5 items-center justify-center shrink-0">
                                    <AgentAvatar avatar={ag.avatar} className="size-4" />
                                    <span className="absolute -bottom-0.5 -right-0.5 size-1.5 rounded-full bg-emerald-500" />
                                  </span>
                                  <span className="min-w-0">
                                    <span className="block font-medium text-foreground truncate">
                                      {ag.display_name?.trim() || ag.name}
                                    </span>
                                    <span className="flex items-center gap-1 text-[10px] text-muted-foreground truncate">
                                      <ComposerAgentIcon
                                        agent={{ name: ag.harness ?? ag.name, harness: ag.harness }}
                                        className="size-2.5 shrink-0"
                                      />
                                      <span>
                                        {brainLabels[ag.harness ?? ""] ?? ag.harness ?? "Default"}
                                      </span>
                                      {ag.model && <span className="font-mono">· {ag.model}</span>}
                                    </span>
                                  </span>
                                </span>
                                {selected && (
                                  <CheckIcon className="size-3.5 text-primary shrink-0" />
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Charcoal UI .ui-savebar */}
      <footer className="sticky bottom-0 z-20 mt-auto flex items-center justify-between border-t border-border px-6 py-3.5 bg-background shrink-0">
        <span className="text-xs text-muted-foreground tabular-nums">
          {leaderLabel
            ? `Leader: ${leaderLabel} · ${memberAgents.length} additional`
            : "Select a leader agent to continue"}
        </span>
        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!canSubmit}
            loading={saving}
            onClick={() => void handleSubmit()}
            className="font-medium"
          >
            {isEditMode ? "Save Squad" : "Create Squad"}
          </Button>
        </div>
      </footer>
    </div>
  );
}
