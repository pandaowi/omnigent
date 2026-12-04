/** Member directory and per-member Runner and model access settings. */

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  Building2Icon,
  CopyIcon,
  InfoIcon,
  KeyRoundIcon,
  RefreshCwIcon,
  SearchIcon,
  ServerIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { PageScroll } from "@/components/PageScroll";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ComposerAgentIcon } from "@/components/ComposerAgentIcon";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  type AccountListEntry,
  type InviteCreated,
  type PasswordReset,
  createInvite,
  deleteUser,
  listUsers,
  resetUserPassword,
} from "@/lib/accountsApi";
import {
  type HostItem,
  type ReadyHarnessGroup,
  type UserExecutionSetting,
  type OrganizationItem,
  fetchHostsList,
  fetchExecutionOverview,
  updateUserExecution,
  fetchRunnerReadyHarnesses,
  fetchOrganizations,
  addMemberToOrganization,
  removeMemberFromOrganization,
  updateOrganizationMemberRole,
} from "@/lib/runnersApi";
import {
  getCurrentIsAdmin,
  getCurrentIsSupervisor,
  getCurrentUserId,
  resolveIdentity,
  subscribeIdentity,
} from "@/lib/identity";
import { useServerInfo } from "@/lib/CapabilitiesContext";
import { isSingleUserMode } from "@/lib/capabilities";
import { isBootFallbackInfo } from "@/lib/bootCapabilities";
import { useSearchParams } from "@/lib/routing";
import { withBasePath } from "@/lib/basePath";
import { relativeTime, absoluteTime } from "@/lib/relativeTime";

import { groupMembers, isDivisionSupervisor } from "@/lib/memberGroups";

const EMPTY_MEMBER_SELECT = "__member_select_empty__";

function MemberSelect({
  value,
  onValueChange,
  options,
  ...props
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: { value: string; label: string; disabled?: boolean }[];
  id?: string;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
}) {
  return (
    <Select
      value={value || EMPTY_MEMBER_SELECT}
      onValueChange={(next) => onValueChange(next === EMPTY_MEMBER_SELECT ? "" : next)}
      disabled={props.disabled}
    >
      <SelectTrigger {...props}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        {options.map((option) => (
          <SelectItem
            key={option.value || EMPTY_MEMBER_SELECT}
            value={option.value || EMPTY_MEMBER_SELECT}
            disabled={option.disabled}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function MembersPage() {
  const info = useServerInfo();
  const capabilitiesLoading = info === "loading" || isBootFallbackInfo(info);
  const isSingleUser = isSingleUserMode(info);
  const manageable = info !== "loading" && info.accounts_enabled;

  const [meId, setMeId] = useState<string | null>(null);
  const [meIsAdmin, setMeIsAdmin] = useState<boolean | null>(null);
  const [isSupervisor, setIsSupervisor] = useState(false);
  const [users, setUsers] = useState<AccountListEntry[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Organizations & Divisions
  const [organizations, setOrganizations] = useState<OrganizationItem[]>([]);
  const [inviteOrgId, setInviteOrgId] = useState<string>("");
  const [inviteRole, setInviteRole] = useState<string>("member");

  // Execution overview, hosts & ready runtimes
  const [hosts, setHosts] = useState<HostItem[]>([]);
  const [executionMap, setExecutionMap] = useState<Record<string, UserExecutionSetting>>({});

  // Active Member for Dedicated Execution Page View
  const [selectedMember, setSelectedMember] = useState<AccountListEntry | null>(null);
  const [selectedHostId, setSelectedHostId] = useState<string>("");
  const [detectedHarnesses, setDetectedHarnesses] = useState<ReadyHarnessGroup[]>([]);
  const [enabledHarnesses, setEnabledHarnesses] = useState<string[]>([]);
  const [defaultHarness, setDefaultHarness] = useState<string>("antigravity-native");
  const [harnessModelModes, setHarnessModelModes] = useState<Record<string, "all" | "custom">>({});
  const [harnessSelectedModels, setHarnessSelectedModels] = useState<Record<string, string[]>>({});
  const [defaultModel, setDefaultModel] = useState<string>("");
  const [modelFilter, setModelFilter] = useState<Record<string, string>>({});

  // Dialogs
  const [showCreateInvite, setShowCreateInvite] = useState(false);
  const [inviteAsAdmin, setInviteAsAdmin] = useState(false);
  const [inviteResult, setInviteResult] = useState<InviteCreated | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [resetResult, setResetResult] = useState<PasswordReset | null>(null);
  const [resetCopied, setResetCopied] = useState(false);
  const [deletingUser, setDeletingUser] = useState<AccountListEntry | null>(null);
  const [pendingAction, setPendingAction] = useState(false);

  // Search and Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const filterDivision = searchParams.get("division") || "all";
  const setFilterDivision = (division: string) => {
    const next = new URLSearchParams(searchParams);
    if (division === "all") next.delete("division");
    else next.set("division", division);
    setSearchParams(next, { replace: true });
  };
  const [membershipUserId, setMembershipUserId] = useState<string | null>(null);
  const [membershipDivision, setMembershipDivision] = useState("");
  const [membershipRole, setMembershipRole] = useState("member");
  const [membershipSaving, setMembershipSaving] = useState(false);
  const [membershipError, setMembershipError] = useState<string | null>(null);
  const [filterRole, setFilterRole] = useState<string>("all");

  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const managedDivisionIds = useMemo(
    () =>
      new Set([
        ...(users?.find((user) => user.id === meId)?.organizations || [])
          .filter((org) => isDivisionSupervisor(org.role))
          .map((org) => org.id),
        ...organizations
          .filter((org) => org.supervisors?.includes(meId || ""))
          .map((org) => org.id),
      ]),
    [users, organizations, meId],
  );
  const visibleOrganizations = useMemo(
    () =>
      meIsAdmin ? organizations : organizations.filter((org) => managedDivisionIds.has(org.id)),
    [organizations, meIsAdmin, managedDivisionIds],
  );
  const directoryUsers = useMemo(
    () =>
      meIsAdmin
        ? users || []
        : (users || [])
            .filter(
              (user) =>
                !user.is_admin && user.organizations?.some((org) => managedDivisionIds.has(org.id)),
            )
            .map((user) => ({
              ...user,
              organizations: user.organizations?.filter((org) => managedDivisionIds.has(org.id)),
            })),
    [users, meIsAdmin, managedDivisionIds],
  );

  // Allowed hosts for supervisor (scoped to their division(s))
  const displayHosts = useMemo<HostItem[]>(() => {
    if (meIsAdmin) return hosts;
    const allowed = new Set<string>();
    for (const org of visibleOrganizations) {
      if (org.assigned_hosts) {
        for (const hid of org.assigned_hosts) allowed.add(hid);
      }
    }
    return hosts.filter((h) => allowed.has(h.host_id));
  }, [meIsAdmin, hosts, visibleOrganizations]);

  // Refresh users, execution assignments, and organizations
  const refreshUsers = useCallback(async () => {
    setIsRefreshing(true);
    setLoadError(null);
    try {
      const [data, hostsData, execOverview, orgsData] = await Promise.all([
        listUsers().catch(() => null),
        fetchHostsList().catch(() => []),
        fetchExecutionOverview().catch(() => ({})),
        fetchOrganizations().catch(() => []),
      ]);
      setUsers(data ?? []);
      setHosts(hostsData ?? []);
      setExecutionMap(execOverview ?? {});
      setOrganizations(orgsData ?? []);
      if (orgsData && orgsData.length > 0) {
        setInviteOrgId((prev) => prev || orgsData[0].id);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  // Follow identity recovery while this page remains open.
  useEffect(() => {
    if (isSingleUser || capabilitiesLoading) return;
    let active = true;
    const update = (userId: string | null) => {
      if (!active || userId === null) return;
      setMeId(userId);
      setMeIsAdmin(typeof getCurrentIsAdmin === "function" ? getCurrentIsAdmin() : false);
      setIsSupervisor(
        typeof getCurrentIsSupervisor === "function" ? getCurrentIsSupervisor() : false,
      );
    };
    const unsubscribe = subscribeIdentity(() => update(getCurrentUserId()));
    void resolveIdentity().then(update);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [isSingleUser, capabilitiesLoading]);

  useEffect(() => {
    if (!isSingleUser && !capabilitiesLoading && (meIsAdmin || isSupervisor)) {
      void refreshUsers();
    }
  }, [refreshUsers, isSingleUser, capabilitiesLoading, meId, meIsAdmin, isSupervisor]);

  const memberGroups = useMemo(
    () =>
      groupMembers(directoryUsers, {
        isAdmin: !!meIsAdmin,
        managedDivisionIds,
        division: filterDivision,
        role: filterRole,
        search: searchQuery,
      }),
    [directoryUsers, meIsAdmin, managedDivisionIds, filterDivision, filterRole, searchQuery],
  );
  const filteredUsers = useMemo(
    () => [
      ...new Map(
        memberGroups.flatMap((group) =>
          group.roles.flatMap((role) => role.members.map((user) => [user.id, user] as const)),
        ),
      ).values(),
    ],
    [memberGroups],
  );

  const membershipUser = directoryUsers.find((user) => user.id === membershipUserId);
  const saveMembership = async (remove = false) => {
    if (!meIsAdmin || !membershipUser || !membershipDivision) return;
    setMembershipSaving(true);
    setMembershipError(null);
    try {
      const existing = membershipUser.organizations?.find((org) => org.id === membershipDivision);
      const ok = remove
        ? await removeMemberFromOrganization(membershipDivision, membershipUser.id)
        : existing
          ? await updateOrganizationMemberRole(
              membershipDivision,
              membershipUser.id,
              membershipRole,
            )
          : await addMemberToOrganization(membershipDivision, membershipUser.id, membershipRole);
      if (!ok) throw new Error("Could not save division membership. Try again.");
      await refreshUsers();
      setMembershipUserId(null);
      toast.success("Division membership updated");
    } catch {
      setMembershipError("Could not save division membership. Try again.");
    } finally {
      setMembershipSaving(false);
    }
  };

  // Open member execution settings page
  const openMemberExecution = async (u: AccountListEntry) => {
    setSelectedMember(u);
    const exec = executionMap[u.id];
    const hostPool = meIsAdmin ? hosts : displayHosts;
    const hostId = exec?.host_id || (hostPool.length > 0 ? hostPool[0].host_id : "");
    setSelectedHostId(hostId);

    const targetHost = hosts.find((h) => h.host_id === hostId);
    let readyHarnesses: ReadyHarnessGroup[] = [];
    if (targetHost) {
      readyHarnesses = await fetchRunnerReadyHarnesses(targetHost);
    }
    setDetectedHarnesses(readyHarnesses);

    // Initial enabled harnesses
    let initialEnabled: string[];
    if (exec?.allowed_harnesses && exec.allowed_harnesses.length > 0) {
      initialEnabled = exec.allowed_harnesses;
    } else if (exec?.harness) {
      initialEnabled = [exec.harness];
    } else {
      initialEnabled = readyHarnesses.map((rh) =>
        rh.harnessKey === "antigravity"
          ? "antigravity-native"
          : rh.harnessKey === "codex"
            ? "codex-native"
            : `${rh.harnessKey}-native`,
      );
    }
    setEnabledHarnesses(initialEnabled);

    // Default harness
    const dHarness = exec?.harness || initialEnabled[0] || "antigravity-native";
    setDefaultHarness(dHarness);

    // Model modes and selected models per harness
    const modes: Record<string, "all" | "custom"> = {};
    const selected: Record<string, string[]> = {};

    for (const rh of readyHarnesses) {
      const hKey = rh.harnessKey;
      const hNative =
        hKey === "antigravity"
          ? "antigravity-native"
          : hKey === "codex"
            ? "codex-native"
            : `${hKey}-native`;

      if (exec?.allowed_models && exec.allowed_models.length > 0) {
        const matching = exec.allowed_models.filter((m) => rh.models.includes(m));
        if (matching.length > 0) {
          modes[hNative] = "custom";
          selected[hNative] = matching;
        } else {
          modes[hNative] = initialEnabled.includes(hNative) ? "all" : "custom";
          selected[hNative] = [];
        }
      } else {
        modes[hNative] = "all";
        selected[hNative] = [];
      }
    }

    setHarnessModelModes(modes);
    setHarnessSelectedModels(selected);
    setDefaultModel(exec?.default_model || "");
  };

  // Handle Host Change
  const handleHostChange = async (newHostId: string) => {
    setSelectedHostId(newHostId);
    const targetHost = hosts.find((h) => h.host_id === newHostId);
    let readyHarnesses: ReadyHarnessGroup[] = [];
    if (targetHost) {
      readyHarnesses = await fetchRunnerReadyHarnesses(targetHost);
    }
    setDetectedHarnesses(readyHarnesses);
    const enabled = readyHarnesses.map((rh) =>
      rh.harnessKey === "antigravity"
        ? "antigravity-native"
        : rh.harnessKey === "codex"
          ? "codex-native"
          : `${rh.harnessKey}-native`,
    );
    setEnabledHarnesses(enabled);
    setDefaultHarness(enabled[0] || "antigravity-native");

    const modes: Record<string, "all" | "custom"> = {};
    const selected: Record<string, string[]> = {};
    for (const rh of readyHarnesses) {
      const hNative =
        rh.harnessKey === "antigravity"
          ? "antigravity-native"
          : rh.harnessKey === "codex"
            ? "codex-native"
            : `${rh.harnessKey}-native`;
      modes[hNative] = "all";
      selected[hNative] = [];
    }
    setHarnessModelModes(modes);
    setHarnessSelectedModels(selected);
    setDefaultModel(readyHarnesses[0]?.models[0] || "");
  };

  // Toggle harness on/off
  const toggleHarness = (harnessNative: string) => {
    setEnabledHarnesses((prev) => {
      const exists = prev.includes(harnessNative);
      const next = exists ? prev.filter((h) => h !== harnessNative) : [...prev, harnessNative];
      if (defaultHarness === harnessNative && exists) {
        setDefaultHarness(next[0] || "");
      } else if (!exists && prev.length === 0) {
        setDefaultHarness(harnessNative);
      }
      return next;
    });
  };

  // Set model mode for a harness
  const setHarnessMode = (
    harnessNative: string,
    mode: "all" | "custom",
    defaultModelList: string[],
  ) => {
    setHarnessModelModes((prev) => ({ ...prev, [harnessNative]: mode }));
    if (mode === "custom") {
      setHarnessSelectedModels((prev) => {
        if (!prev[harnessNative] || prev[harnessNative].length === 0) {
          return { ...prev, [harnessNative]: defaultModelList.slice(0, 2) };
        }
        return prev;
      });
    }
  };

  // Toggle model checkbox for a harness
  const toggleModelForHarness = (harnessNative: string, modelId: string) => {
    setHarnessSelectedModels((prev) => {
      const current = prev[harnessNative] || [];
      const next = current.includes(modelId)
        ? current.filter((m) => m !== modelId)
        : [...current, modelId];
      return { ...prev, [harnessNative]: next };
    });
  };

  // Select all models for a harness
  const selectAllModelsForHarness = (harnessNative: string, allModels: string[]) => {
    setHarnessSelectedModels((prev) => ({ ...prev, [harnessNative]: [...allModels] }));
  };

  // Clear all models for a harness
  const clearAllModelsForHarness = (harnessNative: string) => {
    setHarnessSelectedModels((prev) => ({ ...prev, [harnessNative]: [] }));
  };

  // Save Execution Settings
  const handleSaveExecution = async () => {
    if (!selectedMember) return;

    if (!selectedHostId) {
      setPendingAction(true);
      const ok = await updateUserExecution(selectedMember.id, null, null, null, null, null);
      setPendingAction(false);
      if (ok) {
        toast.success(`Runner and model access revoked for ${selectedMember.id}`);
        setExecutionMap((prev) => {
          return Object.fromEntries(
            Object.entries(prev).filter(([id]) => id !== selectedMember.id),
          );
        });
        setSelectedMember(null);
        void refreshUsers();
      } else {
        toast.error(`Failed to revoke execution access for ${selectedMember.id}`);
      }
      return;
    }

    if (enabledHarnesses.length === 0) {
      toast.error(
        "Please enable at least one harness for this runner, or choose 'None' to revoke access.",
      );
      return;
    }

    setPendingAction(true);

    let finalAllowedModels: string[] | null = null;
    let anyCustom = false;
    const combinedModels: string[] = [];

    for (const hNative of enabledHarnesses) {
      const mode = harnessModelModes[hNative] || "all";
      if (mode === "custom") {
        anyCustom = true;
        const sel = harnessSelectedModels[hNative] || [];
        combinedModels.push(...sel);
      } else {
        const rh = detectedHarnesses.find(
          (r) =>
            r.harnessKey === hNative ||
            `${r.harnessKey}-native` === hNative ||
            (hNative.startsWith("antigravity") && r.harnessKey === "antigravity") ||
            (hNative.startsWith("codex") && r.harnessKey === "codex"),
        );
        if (rh) {
          combinedModels.push(...rh.models);
        }
      }
    }

    if (anyCustom) {
      finalAllowedModels = combinedModels.length > 0 ? Array.from(new Set(combinedModels)) : [];
    } else {
      finalAllowedModels = null;
    }

    const finalDefaultHarness = enabledHarnesses.includes(defaultHarness)
      ? defaultHarness
      : enabledHarnesses[0];

    let finalDefaultModel: string | null = defaultModel;
    if (
      !finalDefaultModel ||
      (finalAllowedModels && !finalAllowedModels.includes(finalDefaultModel))
    ) {
      finalDefaultModel =
        finalAllowedModels && finalAllowedModels.length > 0 ? finalAllowedModels[0] : null;
      if (!finalDefaultModel) {
        const rh = detectedHarnesses.find(
          (r) =>
            r.harnessKey === finalDefaultHarness ||
            `${r.harnessKey}-native` === finalDefaultHarness,
        );
        finalDefaultModel = rh && rh.models.length > 0 ? rh.models[0] : "gemini-3.8-flash-high";
      }
    }

    const ok = await updateUserExecution(
      selectedMember.id,
      selectedHostId,
      finalAllowedModels,
      finalDefaultHarness,
      finalDefaultModel,
      enabledHarnesses,
    );
    setPendingAction(false);

    if (ok) {
      toast.success(`Execution settings saved for ${selectedMember.id}`);
      setExecutionMap((prev) => ({
        ...prev,
        [selectedMember.id]: {
          host_id: selectedHostId,
          level: 1,
          harness: finalDefaultHarness,
          allowed_harnesses: enabledHarnesses,
          default_model: finalDefaultModel,
          allowed_models: finalAllowedModels,
        },
      }));
      setSelectedMember(null);
      void refreshUsers();
    } else {
      toast.error(`Failed to save execution settings for ${selectedMember.id}`);
    }
  };

  const rebaseUrl = (serverUrl: string): string => {
    try {
      const parsed = new URL(serverUrl);
      return `${window.location.origin}${withBasePath(parsed.pathname)}${parsed.search}${parsed.hash}`;
    } catch {
      return serverUrl;
    }
  };

  const formatTtl = (expiresAt: number | undefined): string => {
    if (expiresAt === undefined) return "soon";
    const secs = Math.max(0, expiresAt - Math.floor(Date.now() / 1000));
    const hours = Math.round(secs / 3600);
    if (hours >= 1) return `${hours}h`;
    return `${Math.max(1, Math.round(secs / 60))}m`;
  };

  // Invite creation
  const onCreateInvite = async () => {
    setPendingAction(true);
    try {
      const result =
        organizations.length > 0 && inviteOrgId
          ? await createInvite(inviteAsAdmin, inviteOrgId, inviteAsAdmin ? "admin" : inviteRole)
          : await createInvite(inviteAsAdmin);
      setPendingAction(false);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setShowCreateInvite(false);
      setInviteResult(result);
      setInviteAsAdmin(false);
      void refreshUsers();
    } catch (err) {
      setPendingAction(false);
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  // Reset password
  const onResetPassword = async (userId: string) => {
    setPendingAction(true);
    try {
      const result = await resetUserPassword(userId);
      setPendingAction(false);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setResetResult(result);
      toast.success(`Password reset for ${userId}`);
    } catch (err) {
      setPendingAction(false);
      toast.error(err instanceof Error ? err.message : String(err));
    }
  };

  // Delete user
  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    setPendingAction(true);
    try {
      const result = await deleteUser(deletingUser.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`User ${deletingUser.id} deleted`);
      setDeletingUser(null);
      void refreshUsers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setPendingAction(false);
    }
  };

  // ═══════════════════════════════════════════════════════════════════════
  // GATING GUARDS
  // ═══════════════════════════════════════════════════════════════════════
  if (isSingleUser) {
    return (
      <PageScroll contentClassName="px-4 md:px-8 text-foreground" extraBottom="2.5rem">
        <h1 className="mb-2 text-2xl font-bold tracking-tight text-foreground">Members</h1>
        <p className="text-sm text-muted-foreground">
          Member management is not available in single-user mode.
        </p>
      </PageScroll>
    );
  }

  if (meIsAdmin === null) {
    return (
      <PageScroll contentClassName="px-4 md:px-8 text-foreground" extraBottom="2.5rem">
        <h1 className="mb-2 text-2xl font-bold tracking-tight text-foreground">Members</h1>
        <p className="text-sm text-muted-foreground">Loading…</p>
      </PageScroll>
    );
  }

  if (!meIsAdmin && !isSupervisor) {
    return (
      <PageScroll contentClassName="px-4 md:px-8 text-foreground" extraBottom="2.5rem">
        <h1 className="mb-2 text-2xl font-bold tracking-tight text-foreground">Members</h1>
        <p className="text-sm text-muted-foreground">
          You don't have permission to manage members.
        </p>
      </PageScroll>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // VIEW 1: DEDICATED MEMBER EXECUTION SETTINGS PAGE
  // ═══════════════════════════════════════════════════════════════════════
  if (selectedMember) {
    const memberInitials = selectedMember.id ? selectedMember.id.slice(0, 2).toUpperCase() : "M";
    const memberRole = selectedMember.is_admin
      ? "Global Admin"
      : selectedMember.organizations?.some((org) =>
            ["supervisor", "admin", "lead"].includes(org.role),
          )
        ? "Supervisor"
        : "Member";
    const runner = displayHosts.find((host) => host.host_id === selectedHostId);
    const startupHarness = detectedHarnesses.find(
      (harness) =>
        `${harness.harnessKey}-native` === defaultHarness || harness.harnessKey === defaultHarness,
    );
    const startupModels =
      startupHarness?.models.filter(
        (model) =>
          (harnessModelModes[defaultHarness] || "all") === "all" ||
          (harnessSelectedModels[defaultHarness] || []).includes(model),
      ) || [];
    const controlClass = "w-full";

    return (
      <PageScroll
        maxWidthClassName="max-w-6xl"
        clearHeader={false}
        contentClassName="px-4 md:px-8 text-foreground"
        extraBottom="2.5rem"
      >
        <header className="ui-header mb-6 border-b border-border pb-6">
          <nav
            aria-label="Breadcrumb"
            className="mb-5 flex items-center gap-2 text-xs text-muted-foreground"
          >
            <button
              type="button"
              onClick={() => setSelectedMember(null)}
              className="rounded hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Members
            </button>
            <span aria-hidden="true">/</span>
            <span className="truncate">{selectedMember.id}</span>
            <span aria-hidden="true">/</span>
            <span className="text-foreground">Execution settings</span>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <div
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-sm font-medium text-muted-foreground"
            >
              {memberInitials}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-semibold tracking-tight">Execution settings</h1>
              <p className="mt-1 break-words text-sm text-muted-foreground">
                Configure Runner and model access for{" "}
                <span className="font-medium text-foreground">{selectedMember.id}</span>.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setSelectedMember(null)}>
              <ArrowLeftIcon className="size-3.5" /> Members
            </Button>
          </div>
        </header>

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_240px]">
          <div className="min-w-0 space-y-5">
            <section
              className="ui-card overflow-hidden rounded-xl border border-border bg-card text-card-foreground"
              aria-labelledby="execution-runner-heading"
            >
              <div className="border-b border-border px-5 py-4">
                <h2
                  id="execution-runner-heading"
                  className="flex items-center gap-2 text-sm font-semibold"
                >
                  <ServerIcon className="size-4 text-muted-foreground" /> Runner host
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Choose where this member can run agents.
                </p>
              </div>
              <div className="ui-field grid gap-3 p-5 sm:grid-cols-[160px_minmax(0,1fr)]">
                <label htmlFor="member-runner" className="pt-2 text-sm font-medium">
                  Assigned Runner
                </label>
                <div>
                  <MemberSelect
                    id="member-runner"
                    value={selectedHostId}
                    onValueChange={(value) => void handleHostChange(value)}
                    disabled={pendingAction}
                    className={controlClass}
                    aria-describedby="member-runner-help"
                    options={[
                      { value: "", label: "No direct Runner assignment" },
                      ...displayHosts.map((host) => ({
                        value: host.host_id,
                        label: `${host.name} · ${host.status === "online" ? "Online" : "Offline"}`,
                      })),
                    ]}
                  />
                  <p
                    id="member-runner-help"
                    className="mt-2 text-xs leading-relaxed text-muted-foreground"
                  >
                    {selectedHostId
                      ? "Harnesses and model options are detected from this Runner."
                      : "Saving removes this member’s direct Runner assignment. Division access is managed separately."}
                  </p>
                </div>
              </div>
            </section>

            {selectedHostId && (
              <section
                className="ui-card overflow-hidden rounded-xl border border-border bg-card text-card-foreground"
                aria-labelledby="execution-harness-heading"
              >
                <div className="border-b border-border px-5 py-4">
                  <h2 id="execution-harness-heading" className="text-sm font-semibold">
                    Harness &amp; model access
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Enable the harnesses this member can use, then choose their model policy.
                  </p>
                </div>
                <div className="space-y-3 p-5">
                  {detectedHarnesses.length === 0 && (
                    <p className="rounded-lg border border-dashed border-border p-5 text-sm text-muted-foreground">
                      No harnesses detected. Check that the Runner is connected and its CLI tools
                      are installed.
                    </p>
                  )}
                  {detectedHarnesses.map((harness) => {
                    const harnessNative = `${harness.harnessKey}-native`;
                    const enabled = enabledHarnesses.includes(harnessNative);
                    const mode = harnessModelModes[harnessNative] || "all";
                    const selected = harnessSelectedModels[harnessNative] || [];
                    const visibleModels = harness.models.filter((model) =>
                      model
                        .toLowerCase()
                        .includes((modelFilter[harnessNative] || "").toLowerCase().trim()),
                    );
                    return (
                      <div
                        key={harnessNative}
                        className="overflow-hidden rounded-lg border border-border"
                      >
                        <div className="flex items-center justify-between gap-3 bg-muted/15 px-4 py-3">
                          <label className="flex min-w-0 cursor-pointer items-center gap-3 text-sm font-medium">
                            <input
                              type="checkbox"
                              checked={enabled}
                              onChange={() => toggleHarness(harnessNative)}
                              disabled={pendingAction}
                              className="size-4 shrink-0 accent-primary"
                            />
                            <ComposerAgentIcon
                              agent={{ name: harness.harnessKey, harness: harness.harnessKey }}
                            />
                            <span className="truncate">{harness.harnessName}</span>
                          </label>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {enabled ? `${harness.models.length} models` : "Disabled"}
                          </span>
                        </div>
                        {enabled && (
                          <div className="space-y-4 border-t border-border p-4">
                            <fieldset
                              className="flex flex-wrap gap-x-5 gap-y-3"
                              disabled={pendingAction}
                            >
                              <legend className="mb-3 text-xs font-medium text-muted-foreground">
                                Allowed models
                              </legend>
                              <label className="flex cursor-pointer items-center gap-2 text-sm">
                                <input
                                  type="radio"
                                  name={`model-policy-${harnessNative}`}
                                  checked={mode === "all"}
                                  onChange={() =>
                                    setHarnessMode(harnessNative, "all", harness.models)
                                  }
                                  className="size-4 accent-primary"
                                />
                                All models
                              </label>
                              <label className="flex cursor-pointer items-center gap-2 text-sm">
                                <input
                                  type="radio"
                                  name={`model-policy-${harnessNative}`}
                                  checked={mode === "custom"}
                                  onChange={() =>
                                    setHarnessMode(harnessNative, "custom", harness.models)
                                  }
                                  className="size-4 accent-primary"
                                />
                                Selected models{" "}
                                <span className="text-xs tabular-nums text-muted-foreground">
                                  ({selected.length})
                                </span>
                              </label>
                            </fieldset>
                            {mode === "all" ? (
                              <p className="text-xs text-muted-foreground">
                                This harness uses an unrestricted model policy.
                              </p>
                            ) : (
                              <div className="space-y-3">
                                <div className="flex flex-wrap items-center gap-2">
                                  <div className="relative min-w-40 flex-1">
                                    <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                      aria-label={`Search ${harness.harnessName} models`}
                                      placeholder="Search models…"
                                      value={modelFilter[harnessNative] || ""}
                                      onChange={(event) =>
                                        setModelFilter((previous) => ({
                                          ...previous,
                                          [harnessNative]: event.target.value,
                                        }))
                                      }
                                      className="h-9 bg-background pl-9 text-sm"
                                    />
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      selectAllModelsForHarness(harnessNative, harness.models)
                                    }
                                    disabled={pendingAction}
                                  >
                                    Select all
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => clearAllModelsForHarness(harnessNative)}
                                    disabled={pendingAction}
                                  >
                                    Clear
                                  </Button>
                                </div>
                                <div className="max-h-64 overflow-y-auto rounded-md border border-border divide-y divide-border">
                                  {visibleModels.length === 0 && (
                                    <p className="px-3 py-5 text-center text-sm text-muted-foreground">
                                      No matching models.
                                    </p>
                                  )}
                                  {visibleModels.map((model) => (
                                    <label
                                      key={model}
                                      className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-muted/30"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={selected.includes(model)}
                                        onChange={() => toggleModelForHarness(harnessNative, model)}
                                        disabled={pendingAction}
                                        className="size-4 shrink-0 accent-primary"
                                      />
                                      <span className="min-w-0 break-all font-mono text-xs">
                                        {model}
                                      </span>
                                    </label>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {selectedHostId && enabledHarnesses.length > 0 && detectedHarnesses.length > 0 && (
              <section
                className="ui-card overflow-hidden rounded-xl border border-border bg-card text-card-foreground"
                aria-labelledby="execution-defaults-heading"
              >
                <div className="border-b border-border px-5 py-4">
                  <h2 id="execution-defaults-heading" className="text-sm font-semibold">
                    Startup defaults
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Choose the initial harness and model for new sessions.
                  </p>
                </div>
                <div className="divide-y divide-border px-5">
                  <div className="ui-field grid gap-3 py-5 sm:grid-cols-[160px_minmax(0,1fr)]">
                    <label htmlFor="member-default-harness" className="pt-2 text-sm font-medium">
                      Default harness
                    </label>
                    <MemberSelect
                      id="member-default-harness"
                      className={controlClass}
                      value={enabledHarnesses.includes(defaultHarness) ? defaultHarness : ""}
                      disabled={pendingAction}
                      onValueChange={(value) => {
                        setDefaultHarness(value);
                        setDefaultModel("");
                      }}
                      options={[
                        { value: "", label: "Select a harness", disabled: true },
                        ...detectedHarnesses
                          .filter((harness) =>
                            enabledHarnesses.includes(`${harness.harnessKey}-native`),
                          )
                          .map((harness) => ({
                            value: `${harness.harnessKey}-native`,
                            label: harness.harnessName,
                          })),
                      ]}
                    />
                  </div>
                  <div className="ui-field grid gap-3 py-5 sm:grid-cols-[160px_minmax(0,1fr)]">
                    <label htmlFor="member-default-model" className="pt-2 text-sm font-medium">
                      Default model
                    </label>
                    <div>
                      <MemberSelect
                        id="member-default-model"
                        className={controlClass}
                        value={defaultModel}
                        disabled={pendingAction || startupModels.length === 0}
                        onValueChange={setDefaultModel}
                        aria-describedby="member-model-help"
                        options={[
                          { value: "", label: "Automatic" },
                          ...(defaultModel && !startupModels.includes(defaultModel)
                            ? [
                                {
                                  value: defaultModel,
                                  label: `${defaultModel} (not available)`,
                                  disabled: true,
                                },
                              ]
                            : []),
                          ...startupModels.map((model) => ({ value: model, label: model })),
                        ]}
                      />
                      <p id="member-model-help" className="mt-2 text-xs text-muted-foreground">
                        {startupModels.length === 0
                          ? "Enable a harness and allow a model to choose a default."
                          : "Only allowed models are listed. Automatic lets the platform choose a default."}
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            )}
            <footer className="ui-savebar sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background py-4">
              <span className="text-xs text-muted-foreground">
                Changes take effect after saving.
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  disabled={pendingAction}
                  onClick={() => setSelectedMember(null)}
                >
                  Cancel
                </Button>
                <Button onClick={handleSaveExecution} disabled={pendingAction}>
                  {pendingAction ? "Saving…" : "Save settings"}
                </Button>
              </div>
            </footer>
          </div>
          <aside
            className="space-y-5 border-t border-border pt-5 xl:border-l xl:border-t-0 xl:pl-5 xl:pt-1"
            aria-label="Member properties"
          >
            <h2 className="text-sm font-semibold">Properties</h2>
            <dl className="space-y-5 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Account</dt>
                <dd className="mt-1">
                  {selectedMember.has_password ? "Local account" : "External identity"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Role</dt>
                <dd className="mt-1">{memberRole}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Divisions</dt>
                <dd className="mt-1 break-words">
                  {selectedMember.organizations?.map((org) => org.name).join(", ") || "No division"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Runner</dt>
                <dd className="mt-1 break-words">{runner?.name || "No direct assignment"}</dd>
              </div>
              {runner && (
                <div>
                  <dt className="text-xs text-muted-foreground">Connection</dt>
                  <dd className="mt-1">{runner.status === "online" ? "Online" : "Offline"}</dd>
                </div>
              )}
            </dl>
            <p className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
              Runner and model settings control this member’s execution access. Division policies
              continue to apply.
            </p>
          </aside>
        </div>
      </PageScroll>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // VIEW 2: MEMBERS LIST OVERVIEW (DEFAULT PAGE)
  // ═══════════════════════════════════════════════════════════════════════
  const totalCount = directoryUsers.length;
  const adminCount =
    directoryUsers.filter(
      (u) =>
        u.is_admin ||
        u.organizations?.some(
          (o) => o.role === "supervisor" || o.role === "admin" || o.role === "lead",
        ),
    ).length ?? 0;
  const onlineRunners = displayHosts.filter((h) => h.status === "online").length;

  return (
    <PageScroll
      maxWidthClassName="max-w-none"
      clearHeader={false}
      contentClassName="px-4 md:px-8 text-foreground"
      extraBottom="2.5rem"
    >
      <header className="ui-header mb-6 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="mb-2 text-xs text-muted-foreground">Administration / People</p>
          <div className="flex items-center gap-3">
            <h1 className="settings-page-title text-2xl font-semibold tracking-tight">Members</h1>
            <Badge variant="secondary" className="tabular-nums">
              {users === null ? "…" : totalCount}
            </Badge>
          </div>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Manage your people, division membership, and access to Runners and models.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refreshUsers()}
            disabled={isRefreshing}
            aria-label="Refresh members list"
          >
            <RefreshCwIcon className={`size-4 ${isRefreshing ? "animate-spin" : ""}`} /> Refresh
          </Button>
          {manageable && (
            <div data-settings-item="members-invite">
              <Button
                size="sm"
                onClick={() => {
                  if (visibleOrganizations.some((org) => org.id === filterDivision))
                    setInviteOrgId(filterDivision);
                  setShowCreateInvite(true);
                }}
                disabled={pendingAction}
                aria-label="Invite member"
                data-settings-control="members-invite:invite"
              >
                <UserPlusIcon className="size-4" /> Invite member
              </Button>
            </div>
          )}
        </div>
      </header>

      {!manageable && (
        <div className="mb-5 flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
          <InfoIcon className="mt-0.5 size-4 shrink-0" />
          <p>
            Single Sign-On is active. Members are added on first sign-in through your identity
            provider. Invitations, password resets, and account removal are managed there.
          </p>
        </div>
      )}
      {loadError && (
        <div
          role="alert"
          className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-destructive/30 p-4 text-sm text-destructive"
        >
          <span className="flex items-center gap-2">
            <AlertCircleIcon className="size-4" /> Failed to load members: {loadError}
          </span>
          <Button variant="ghost" size="sm" onClick={() => void refreshUsers()}>
            Retry
          </Button>
        </div>
      )}

      <dl className="mb-6 grid grid-cols-2 divide-x divide-border rounded-lg border border-border bg-card sm:grid-cols-4">
        <div className="px-4 py-3">
          <dt className="text-xs text-muted-foreground">Members</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums">
            {users === null ? "—" : totalCount}
          </dd>
        </div>
        <div className="px-4 py-3">
          <dt className="text-xs text-muted-foreground">Admins &amp; supervisors</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums">
            {users === null ? "—" : adminCount}
          </dd>
        </div>
        <div className="border-t border-border px-4 py-3 sm:border-t-0">
          <dt className="text-xs text-muted-foreground">Runners online</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums">
            {users === null ? (
              "—"
            ) : (
              <>
                {onlineRunners}
                <span className="ml-1 text-xs font-normal text-muted-foreground">
                  / {displayHosts.length}
                </span>
              </>
            )}
          </dd>
        </div>
        <div className="border-t border-border px-4 py-3 sm:border-t-0">
          <dt className="text-xs text-muted-foreground">Divisions</dt>
          <dd className="mt-1 text-xl font-semibold tabular-nums">
            {users === null ? "—" : visibleOrganizations.length}
          </dd>
        </div>
      </dl>

      <section
        className="ui-card overflow-hidden rounded-xl border border-border bg-card text-card-foreground"
        data-settings-item="members-list"
        aria-label="Member directory"
      >
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <div className="relative min-w-48 flex-1 sm:max-w-sm">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Search members"
              placeholder="Search members or divisions…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 bg-background pl-9 pr-8 text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
              >
                <XIcon className="size-3.5" />
              </button>
            )}
          </div>
          <MemberSelect
            aria-label="Filter by division"
            value={filterDivision}
            onValueChange={setFilterDivision}
            className="w-44 max-w-full"
            options={[
              { value: "all", label: "All divisions" },
              ...visibleOrganizations.map((org) => ({ value: org.id, label: org.name })),
            ]}
          />
          <MemberSelect
            aria-label="Filter by role"
            value={filterRole}
            onValueChange={setFilterRole}
            className="w-40"
            options={[
              { value: "all", label: "All roles" },
              ...(meIsAdmin ? [{ value: "admin", label: "Global Admin" }] : []),
              { value: "supervisor", label: "Supervisor" },
              { value: "member", label: "Member" },
            ]}
          />
          <span
            className="ml-auto px-1 text-xs text-muted-foreground tabular-nums"
            aria-live="polite"
          >
            {filteredUsers.length} of {totalCount}
          </span>
        </div>
        <div
          className="overflow-x-auto"
          data-settings-region="members-list:members"
          aria-busy={users === null || isRefreshing}
        >
          <table className="w-full min-w-[1040px] table-fixed text-sm">
            <colgroup>
              <col className="w-[18%]" />
              <col className="w-[22%]" />
              <col />
              <col className="w-[16%]" />
              <col className="w-[9%]" />
              <col className="w-48" />
            </colgroup>
            <caption className="sr-only">
              Members, division roles, Runner assignments, and model access
            </caption>
            <thead className="border-b border-border bg-muted/25 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 text-left font-medium">
                  Member
                </th>
                <th scope="col" className="px-4 py-3 text-left font-medium">
                  Role &amp; division
                </th>
                <th scope="col" className="px-4 py-3 text-left font-medium">
                  Runner
                </th>
                <th scope="col" className="px-4 py-3 text-left font-medium">
                  Model access
                </th>
                <th scope="col" className="px-4 py-3 text-left font-medium whitespace-nowrap">
                  Last sign-in
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users === null ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground">
                    Loading members…
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-14 text-center">
                    <UsersIcon className="mx-auto mb-3 size-7 text-muted-foreground" />
                    <p className="font-medium">
                      {users.length === 0 ? "No members yet." : "No matching members"}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {users.length === 0
                        ? "Invite your first member to start collaborating."
                        : "Try another name, division, or role."}
                    </p>
                    {(searchQuery || filterDivision !== "all" || filterRole !== "all") && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-4"
                        onClick={() => {
                          setSearchQuery("");
                          setFilterDivision("all");
                          setFilterRole("all");
                        }}
                      >
                        Clear filters
                      </Button>
                    )}
                  </td>
                </tr>
              ) : (
                memberGroups.map((group) => (
                  <Fragment key={group.id}>
                    <tr className="border-y border-border bg-muted/30">
                      <th colSpan={6} scope="rowgroup" className="p-0 text-left">
                        <button
                          type="button"
                          aria-label={`Toggle ${group.label}`}
                          aria-expanded={!collapsedGroups.has(group.id)}
                          className="flex w-full items-center gap-2 px-4 py-3 text-sm font-medium hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                          onClick={() =>
                            setCollapsedGroups((previous) => {
                              const next = new Set(previous);
                              if (next.has(group.id)) next.delete(group.id);
                              else next.add(group.id);
                              return next;
                            })
                          }
                        >
                          <ChevronDownIcon
                            className={`size-4 text-muted-foreground transition-transform ${collapsedGroups.has(group.id) ? "-rotate-90" : ""}`}
                          />
                          <span
                            className={`flex size-7 shrink-0 items-center justify-center rounded-md ${group.id === "administrators" ? "bg-primary/10 text-primary" : group.divisionId ? "bg-link/10 text-link" : "bg-muted text-muted-foreground"}`}
                          >
                            {group.id === "administrators" ? (
                              <ShieldCheckIcon className="size-4" />
                            ) : (
                              <Building2Icon className="size-4" />
                            )}
                          </span>
                          {group.label}
                          <span className="ml-1 rounded-md border border-border px-1.5 text-xs font-normal text-muted-foreground tabular-nums">
                            {group.roles.reduce((count, role) => count + role.members.length, 0)}
                          </span>
                        </button>
                      </th>
                    </tr>
                    {!collapsedGroups.has(group.id) &&
                      group.roles.map((roleGroup) => (
                        <Fragment key={roleGroup.role}>
                          {group.id !== "administrators" && (
                            <tr className="bg-background/40">
                              <th
                                colSpan={6}
                                scope="rowgroup"
                                className="px-10 py-2 text-left text-xs font-medium text-muted-foreground"
                              >
                                <span className="inline-flex items-center gap-2">
                                  {roleGroup.role === "supervisor" ? (
                                    <ShieldCheckIcon className="size-3.5 text-primary" />
                                  ) : (
                                    <UsersIcon className="size-3.5 text-status-green" />
                                  )}
                                  {roleGroup.label}
                                  <span className="ml-1 tabular-nums">
                                    {roleGroup.members.length}
                                  </span>
                                </span>
                              </th>
                            </tr>
                          )}
                          {roleGroup.members.map((u) => {
                            const exec = executionMap[u.id];
                            const assignedHost = hosts.find(
                              (host) => host.host_id === exec?.host_id,
                            );
                            const supervisor = roleGroup.role === "supervisor";
                            const rowOrganizations = group.divisionId
                              ? u.organizations?.filter((org) => org.id === group.divisionId)
                              : u.organizations;
                            const harnesses =
                              exec?.allowed_harnesses || (exec?.harness ? [exec.harness] : []);
                            return (
                              <tr key={u.id} className="transition-colors hover:bg-muted/30">
                                <td className="px-4 py-4">
                                  <div className="flex items-center gap-3">
                                    <div
                                      aria-hidden="true"
                                      className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-xs font-medium text-muted-foreground"
                                    >
                                      {u.id.slice(0, 2).toUpperCase()}
                                    </div>
                                    <div className="min-w-0">
                                      <button
                                        type="button"
                                        onClick={() => void openMemberExecution(u)}
                                        title={u.id}
                                        className="block max-w-56 truncate rounded text-left font-medium text-foreground hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                      >
                                        {u.id}
                                      </button>
                                      <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                                        <span>{u.has_password ? "Local account" : "External"}</span>
                                        {u.id === meId && <span>(you)</span>}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-4 align-middle">
                                  <div className="flex flex-col items-start gap-2 text-left">
                                    <Badge
                                      variant="secondary"
                                      className="gap-1.5 rounded-md px-2 py-1 font-medium"
                                    >
                                      {u.is_admin || supervisor ? (
                                        <ShieldCheckIcon className="size-3 text-primary" />
                                      ) : (
                                        <UsersIcon className="size-3 text-status-green" />
                                      )}
                                      {u.is_admin ? "Admin" : supervisor ? "Supervisor" : "Member"}
                                    </Badge>
                                    <div className="flex w-full flex-wrap justify-start gap-1.5">
                                      {rowOrganizations?.length ? (
                                        rowOrganizations.map((org) => (
                                          <span
                                            key={org.id}
                                            className="max-w-full rounded-md border border-border bg-muted/30 px-2 py-1 text-xs text-foreground break-words"
                                          >
                                            {org.name}
                                          </span>
                                        ))
                                      ) : (
                                        <span className="px-2 text-xs text-muted-foreground">
                                          Unassigned
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-4">
                                  {assignedHost ? (
                                    <>
                                      <span className="flex items-center gap-2">
                                        <ServerIcon className="size-3.5 shrink-0 text-link" />
                                        <span
                                          className="min-w-0 truncate"
                                          title={assignedHost.name}
                                        >
                                          {assignedHost.name}
                                        </span>
                                      </span>
                                      <div className="mt-1.5 flex items-center gap-2 text-xs">
                                        <span
                                          className={`inline-flex shrink-0 items-center gap-1.5 ${assignedHost.status === "online" ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"}`}
                                        >
                                          <span
                                            aria-hidden="true"
                                            className={`size-1.5 rounded-full ${assignedHost.status === "online" ? "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.45)]" : "bg-muted-foreground/50"}`}
                                          />
                                          {assignedHost.status === "online" ? "Online" : "Offline"}
                                        </span>
                                      </div>
                                      {harnesses.length > 0 && (
                                        <span
                                          className="mt-1 block truncate text-xs text-muted-foreground"
                                          title={harnesses
                                            .map((h) => h.replace(/-native$/, ""))
                                            .join(", ")}
                                        >
                                          {harnesses
                                            .map((h) => h.replace(/-native$/, ""))
                                            .join(", ")}
                                        </span>
                                      )}
                                    </>
                                  ) : (
                                    <span className="text-xs text-muted-foreground">
                                      No direct assignment
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-4">
                                  {!assignedHost ? (
                                    <span className="text-xs text-muted-foreground">—</span>
                                  ) : exec?.allowed_models == null ? (
                                    <span className="text-xs">All models</span>
                                  ) : exec.allowed_models.length === 0 ? (
                                    <span className="text-xs text-muted-foreground">
                                      No models allowed
                                    </span>
                                  ) : (
                                    <div className="max-w-48">
                                      <span
                                        className="block truncate text-xs font-mono"
                                        title={exec.allowed_models.join(", ")}
                                      >
                                        {exec.allowed_models[0]}
                                      </span>
                                      {exec.allowed_models.length > 1 && (
                                        <span className="mt-1 block text-xs text-muted-foreground">
                                          +{exec.allowed_models.length - 1} more
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </td>
                                <td className="px-4 py-4 text-xs text-muted-foreground whitespace-nowrap">
                                  {u.last_login_at ? (
                                    <span title={absoluteTime(u.last_login_at * 1000)}>
                                      {relativeTime(u.last_login_at * 1000)}
                                    </span>
                                  ) : (
                                    "Never"
                                  )}
                                </td>
                                <td className="px-4 py-4 text-right">
                                  <div className="grid grid-cols-[88px_32px_32px_32px] items-center justify-end gap-1">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-8 w-full justify-center gap-1.5 text-xs"
                                      onClick={() => void openMemberExecution(u)}
                                    >
                                      <SlidersHorizontalIcon className="size-3.5 text-link" />{" "}
                                      Access
                                    </Button>
                                    {meIsAdmin ? (
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="size-8 text-link"
                                        aria-label={`Manage division membership for ${u.id}`}
                                        title="Division membership"
                                        onClick={() => {
                                          setMembershipUserId(u.id);
                                          const division =
                                            u.organizations?.find(
                                              (org) => org.id === filterDivision,
                                            ) || u.organizations?.[0];
                                          setMembershipDivision(
                                            division?.id || visibleOrganizations[0]?.id || "",
                                          );
                                          setMembershipRole(
                                            division?.role === "supervisor"
                                              ? "supervisor"
                                              : "member",
                                          );
                                          setMembershipError(null);
                                        }}
                                      >
                                        <Building2Icon className="size-3.5" />
                                      </Button>
                                    ) : (
                                      <span />
                                    )}
                                    {manageable && (!isSupervisor || !u.is_admin) ? (
                                      <>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="size-8 text-muted-foreground"
                                          aria-label={`Reset password for ${u.id}`}
                                          title={
                                            u.has_password
                                              ? "Reset password"
                                              : "External account — password managed by identity provider"
                                          }
                                          onClick={() => void onResetPassword(u.id)}
                                          disabled={!u.has_password || pendingAction}
                                          data-settings-row-action="resetPassword"
                                        >
                                          <KeyRoundIcon className="size-3.5" />
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="size-8 text-muted-foreground hover:text-destructive"
                                          aria-label={`Remove ${u.id}`}
                                          title={
                                            u.id === meId
                                              ? "You cannot remove your own account"
                                              : "Remove member"
                                          }
                                          onClick={() => setDeletingUser(u)}
                                          disabled={u.id === meId || pendingAction}
                                          data-settings-row-action="remove"
                                        >
                                          <Trash2Icon className="size-3.5" />
                                        </Button>
                                      </>
                                    ) : (
                                      <>
                                        <span aria-hidden="true" />
                                        <span aria-hidden="true" />
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </Fragment>
                      ))}
                  </Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
          Open a member to configure Runner and model access. Members in multiple divisions appear
          in each division; totals count unique accounts.
        </div>
      </section>

      <Dialog
        open={membershipUserId !== null && !!meIsAdmin}
        onOpenChange={(open) => {
          if (!open && !membershipSaving) setMembershipUserId(null);
        }}
      >
        <DialogContent className="h-[min(640px,calc(100vh-4rem))] !flex flex-col !rounded-xl p-0 gap-0 overflow-hidden sm:max-w-lg">
          <DialogHeader className="shrink-0 border-b border-border p-5">
            <DialogTitle>Division membership</DialogTitle>
            <DialogDescription>
              Manage divisions and division roles for {membershipUserId}. Runner and model access
              are configured separately.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
            <div className="ui-field space-y-2">
              <label htmlFor="membership-division" className="text-sm font-medium">
                Division
              </label>
              <MemberSelect
                id="membership-division"
                className="w-full"
                value={membershipDivision}
                disabled={membershipSaving}
                onValueChange={(id) => {
                  setMembershipDivision(id);
                  const role = membershipUser?.organizations?.find((org) => org.id === id)?.role;
                  setMembershipRole(role === "supervisor" ? "supervisor" : "member");
                }}
                options={visibleOrganizations.map((org) => ({ value: org.id, label: org.name }))}
              />
            </div>
            <div className="ui-field space-y-2">
              <label htmlFor="membership-role" className="text-sm font-medium">
                Division role
              </label>
              <MemberSelect
                id="membership-role"
                className="w-full"
                value={membershipRole}
                disabled={membershipSaving}
                onValueChange={setMembershipRole}
                options={[
                  { value: "member", label: "Member" },
                  { value: "supervisor", label: "Supervisor" },
                ]}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Global administrator access is separate from a role in a division. Removing membership
              may remove access to that division’s resources.
            </p>
            {membershipError && (
              <p role="alert" className="text-sm text-destructive">
                {membershipError}
              </p>
            )}
          </div>
          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border p-4">
            <Button
              variant="outline"
              size="sm"
              disabled={
                membershipSaving ||
                !membershipUser?.organizations?.some((org) => org.id === membershipDivision)
              }
              onClick={() => {
                if (window.confirm(`Remove ${membershipUserId} from this division?`))
                  void saveMembership(true);
              }}
            >
              Remove membership
            </Button>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={membershipSaving}
                onClick={() => setMembershipUserId(null)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={membershipSaving || !membershipDivision}
                onClick={() => void saveMembership()}
              >
                Save membership
              </Button>
            </div>
          </footer>
        </DialogContent>
      </Dialog>

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL 1: CREATE INVITE DIALOG
          ═══════════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={showCreateInvite}
        onOpenChange={(open) => {
          setShowCreateInvite(open);
          if (!open) setInviteAsAdmin(false);
        }}
      >
        <DialogContent className="h-[min(640px,calc(100vh-4rem))] !flex flex-col !rounded-xl p-0 gap-0 overflow-hidden sm:max-w-lg">
          <DialogHeader className="shrink-0 border-b border-border p-5">
            <div className="mx-auto sm:mx-0 mb-3 flex size-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
              <UserPlusIcon className="size-5.5" />
            </div>
            <DialogTitle className="text-lg font-bold">Invite member</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Create an invite link for a new member to join this instance.
            </DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Generate an invite link for a new member. The recipient will choose their own username
              and password upon registration.
            </p>

            {/* Division / Organization selector */}
            {organizations.length > 0 && (
              <div className="space-y-1.5">
                <label htmlFor="invite_org" className="text-xs font-semibold text-foreground">
                  Division
                </label>
                <MemberSelect
                  id="invite_org"
                  value={inviteOrgId}
                  onValueChange={setInviteOrgId}
                  className="w-full"
                  options={[
                    ...(meIsAdmin ? [{ value: "", label: "No division" }] : []),
                    ...visibleOrganizations.map((org) => ({ value: org.id, label: org.name })),
                  ]}
                />
              </div>
            )}

            {/* Role selector */}
            <div className="space-y-1.5">
              <label htmlFor="invite_role" className="text-xs font-semibold text-foreground">
                Role
              </label>
              <MemberSelect
                id="invite_role"
                value={inviteRole}
                onValueChange={setInviteRole}
                disabled={!meIsAdmin}
                className="w-full"
                options={[
                  { value: "member", label: "Member" },
                  ...(meIsAdmin ? [{ value: "supervisor", label: "Supervisor" }] : []),
                ]}
              />
              {!meIsAdmin && (
                <p className="text-xs text-muted-foreground">
                  Supervisors can only invite members to their assigned division.
                </p>
              )}
            </div>

            {meIsAdmin && (
              <div className="flex items-center gap-2 pt-2 border-t border-border/50">
                <input
                  type="checkbox"
                  id="is_admin"
                  checked={inviteAsAdmin}
                  onChange={(e) => setInviteAsAdmin(e.target.checked)}
                  className="size-4 rounded border-input accent-primary cursor-pointer"
                />
                <label htmlFor="is_admin" className="text-xs cursor-pointer select-none">
                  Grant Global Administrator privileges
                </label>
              </div>
            )}
          </div>
          <footer className="mt-auto flex shrink-0 justify-end gap-2 border-t border-border p-4">
            <Button type="button" variant="outline" onClick={() => setShowCreateInvite(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void onCreateInvite()}
              disabled={pendingAction}
              className="font-medium"
            >
              {pendingAction ? "Creating…" : "Create invite"}
            </Button>
          </footer>
        </DialogContent>
      </Dialog>

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL 2: INVITE CREATED RESULT DIALOG
          ═══════════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={inviteResult !== null}
        onOpenChange={(open) => {
          if (!open) setInviteResult(null);
        }}
      >
        <DialogContent className="h-[min(640px,calc(100vh-4rem))] !flex flex-col !rounded-xl p-0 gap-0 overflow-hidden sm:max-w-lg">
          <DialogHeader className="shrink-0 border-b border-border p-5">
            <div className="mx-auto sm:mx-0 mb-3 flex size-11 items-center justify-center rounded-xl border border-border bg-muted text-foreground">
              <CheckCircle2Icon className="size-5.5" />
            </div>
            <DialogTitle className="text-lg font-bold">Invite URL</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Send this single-use URL to the new member. It expires in{" "}
              {formatTtl(inviteResult?.expires_at)}. This URL is shown only once.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-3">
            <Input
              readOnly
              aria-label="Invite URL"
              value={rebaseUrl(inviteResult?.register_url || "")}
              className="font-mono text-xs bg-background/80 select-all"
            />
          </div>

          <footer className="mt-auto flex shrink-0 flex-col gap-2 border-t border-border p-4 sm:flex-row">
            <Button
              className="w-full font-medium"
              onClick={() => {
                if (inviteResult) {
                  void navigator.clipboard.writeText(rebaseUrl(inviteResult.register_url));
                  setInviteCopied(true);
                  toast.success("Invite link copied to clipboard");
                  setTimeout(() => setInviteCopied(false), 2000);
                }
              }}
            >
              <CopyIcon className="size-4 mr-1.5" />
              {inviteCopied ? "Copied!" : "Copy Link"}
            </Button>
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => setInviteResult(null)}
            >
              Done
            </Button>
          </footer>
        </DialogContent>
      </Dialog>

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL 3: PASSWORD RESET RESULT DIALOG
          ═══════════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={resetResult !== null}
        onOpenChange={(open) => {
          if (!open) setResetResult(null);
        }}
      >
        <DialogContent className="h-[min(640px,calc(100vh-4rem))] !flex flex-col !rounded-xl p-0 gap-0 overflow-hidden sm:max-w-lg">
          <DialogHeader className="shrink-0 border-b border-border p-5">
            <div className="mx-auto sm:mx-0 mb-3 flex size-11 items-center justify-center rounded-xl border border-border bg-muted text-foreground">
              <KeyRoundIcon className="size-5.5" />
            </div>
            <DialogTitle className="text-lg font-bold">
              New password for {resetResult?.id}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Send this temporary password to <strong>{resetResult?.id}</strong>. It is shown only
              once and all existing active sessions have been revoked.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-3">
            <Input
              readOnly
              aria-label={`New password for ${resetResult?.id || "member"}`}
              value={resetResult?.new_password || ""}
              className="font-mono text-sm font-bold bg-background/80 select-all"
            />
          </div>

          <footer className="mt-auto flex shrink-0 flex-col gap-2 border-t border-border p-4 sm:flex-row">
            <Button
              className="w-full font-medium"
              onClick={() => {
                if (resetResult) {
                  void navigator.clipboard.writeText(resetResult.new_password);
                  setResetCopied(true);
                  toast.success("Password copied to clipboard");
                  setTimeout(() => setResetCopied(false), 2000);
                }
              }}
            >
              <CopyIcon className="size-4 mr-1.5" />
              {resetCopied ? "Copied!" : "Copy Password"}
            </Button>
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => setResetResult(null)}
            >
              Done
            </Button>
          </footer>
        </DialogContent>
      </Dialog>

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL 4: REMOVE USER CONFIRMATION DIALOG
          ═══════════════════════════════════════════════════════════════════════ */}
      <Dialog open={!!deletingUser} onOpenChange={() => setDeletingUser(null)}>
        <DialogContent className="h-[min(640px,calc(100vh-4rem))] !flex flex-col !rounded-xl p-0 gap-0 overflow-hidden sm:max-w-lg">
          <DialogHeader className="shrink-0 border-b border-border p-5">
            <div className="mx-auto sm:mx-0 mb-3 flex size-11 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/10 text-destructive">
              <Trash2Icon className="size-5.5" />
            </div>
            <DialogTitle className="text-lg font-bold">Remove {deletingUser?.id}?</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
              Are you sure you want to remove user <strong>{deletingUser?.id}</strong>? All assigned
              permissions, runner mappings, and active sessions will be permanently revoked. This
              action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <footer className="mt-auto flex shrink-0 justify-end gap-2 border-t border-border p-4">
            <Button variant="outline" onClick={() => setDeletingUser(null)}>
              Cancel
            </Button>
            <Button
              data-settings-row-action="remove"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={pendingAction}
              className="font-semibold"
            >
              {pendingAction ? "Removing…" : "Remove"}
            </Button>
          </footer>
        </DialogContent>
      </Dialog>
    </PageScroll>
  );
}
