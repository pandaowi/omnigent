/**
 * Divisions & Organizations Management Page (/settings/divisions).
 *
 * Dedicated RBAC management for Organizational Divisions:
 * - Admin: Create/delete divisions, designate division supervisors, and allocate runners & models to divisions.
 * - Supervisor: View their assigned division, allocated runner machines/models, and team members.
 */

import { useCallback, useEffect, useState } from "react";
import {
  Building2Icon,
  UsersIcon,
  ServerIcon,
  PlusIcon,
  Trash2Icon,
  RefreshCwIcon,
  ShieldCheckIcon,
  SearchIcon,
} from "lucide-react";
import { toast } from "sonner";
import { PageScroll } from "@/components/PageScroll";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { listUsers, type AccountListEntry } from "@/lib/accountsApi";
import {
  type OrganizationItem,
  type OrganizationDetail,
  type HostItem,
  type ReadyHarnessGroup,
  fetchOrganizations,
  fetchOrganizationDetails,
  createOrganization,
  deleteOrganization,
  addMemberToOrganization,
  removeMemberFromOrganization,
  updateOrganizationMemberRole,
  fetchHostsList,
  fetchRunnerReadyHarnesses,
  assignOrgToHost,
  unassignOrgFromHost,
} from "@/lib/runnersApi";

export function DivisionsPage() {
  const isAdmin = useIsAdmin();

  const [organizations, setOrganizations] = useState<OrganizationItem[]>([]);
  const [hosts, setHosts] = useState<HostItem[]>([]);
  const [allUsers, setAllUsers] = useState<AccountListEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modelSearch, setModelSearch] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Create Division Modal
  const [showCreateOrg, setShowCreateOrg] = useState(false);
  const [newOrgName, setNewOrgName] = useState("");
  const [newOrgDesc, setNewOrgDesc] = useState("");

  // Manage Division Detail Modal (Members & Supervisors)
  const [selectedOrgDetail, setSelectedOrgDetail] = useState<OrganizationDetail | null>(null);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [newMemberUsername, setNewMemberUsername] = useState("");
  const [newMemberRole, setNewMemberRole] = useState<string>("member");

  // Assign Runner to Division Modal
  const [showAssignRunnerModal, setShowAssignRunnerModal] = useState(false);
  const [assigningOrg, setAssigningOrg] = useState<OrganizationItem | null>(null);
  const [selectedHostId, setSelectedHostId] = useState<string>("");
  const [hostHarnesses, setHostHarnesses] = useState<ReadyHarnessGroup[]>([]);
  const [selectedModels, setSelectedModels] = useState<string[]>([]);
  const [allowAllModels, setAllowAllModels] = useState<boolean>(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [orgs, hostList, usersList] = await Promise.all([
        fetchOrganizations(),
        fetchHostsList(),
        listUsers().catch(() => []),
      ]);
      setOrganizations(orgs);
      setHosts(hostList);
      setAllUsers(usersList ?? []);
    } catch {
      toast.error("Failed to load divisions");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Handle Create Organization
  const handleCreateOrg = async () => {
    if (!newOrgName.trim()) {
      toast.error("Division name is required");
      return;
    }
    setActionLoading(true);
    const created = await createOrganization(newOrgName.trim(), newOrgDesc.trim() || undefined);
    setActionLoading(false);
    if (created) {
      toast.success(`Division "${created.name}" created successfully`);
      setShowCreateOrg(false);
      setNewOrgName("");
      setNewOrgDesc("");
      void loadData();
    } else {
      toast.error("Failed to create division");
    }
  };

  // Handle Delete Organization
  const handleDeleteOrg = async (org: OrganizationItem) => {
    if (
      !confirm(`Are you sure you want to delete division "${org.name}"? This cannot be undone.`)
    ) {
      return;
    }
    setActionLoading(true);
    const ok = await deleteOrganization(org.id);
    setActionLoading(false);
    if (ok) {
      toast.success(`Division "${org.name}" deleted`);
      void loadData();
    } else {
      toast.error("Failed to delete division");
    }
  };

  // Open Members & Supervisor Modal
  const openManageMembers = async (org: OrganizationItem) => {
    setActionLoading(true);
    const detail = await fetchOrganizationDetails(org.id);
    setActionLoading(false);
    if (detail) {
      setSelectedOrgDetail(detail);
      setNewMemberUsername("");
      setNewMemberRole("member");
      setShowMembersModal(true);
    } else {
      toast.error("Failed to fetch division details");
    }
  };

  // Add Member to Division
  const handleAddMember = async () => {
    if (!selectedOrgDetail || !newMemberUsername.trim()) return;
    setActionLoading(true);
    const ok = await addMemberToOrganization(
      selectedOrgDetail.id,
      newMemberUsername.trim(),
      newMemberRole,
    );
    setActionLoading(false);
    if (ok) {
      toast.success(`Added ${newMemberUsername} to ${selectedOrgDetail.name}`);
      setNewMemberUsername("");
      setNewMemberRole("member");
      const updated = await fetchOrganizationDetails(selectedOrgDetail.id);
      setSelectedOrgDetail(updated);
      void loadData();
    } else {
      toast.error("Failed to add member to division");
    }
  };

  // Toggle Member Role between Member and Supervisor
  const handleToggleSupervisor = async (userId: string, currentRole: string) => {
    if (!selectedOrgDetail) return;
    const newRole = currentRole === "supervisor" ? "member" : "supervisor";
    setActionLoading(true);
    const ok = await updateOrganizationMemberRole(selectedOrgDetail.id, userId, newRole);
    setActionLoading(false);
    if (ok) {
      toast.success(
        newRole === "supervisor"
          ? `Promoted ${userId} to Supervisor`
          : `Reverted ${userId} to Member`,
      );
      const updated = await fetchOrganizationDetails(selectedOrgDetail.id);
      setSelectedOrgDetail(updated);
      void loadData();
    } else {
      toast.error("Failed to update role");
    }
  };

  // Remove Member from Division
  const handleRemoveMember = async (userId: string) => {
    if (!selectedOrgDetail) return;
    if (!confirm(`Remove ${userId} from ${selectedOrgDetail.name}?`)) return;
    setActionLoading(true);
    const ok = await removeMemberFromOrganization(selectedOrgDetail.id, userId);
    setActionLoading(false);
    if (ok) {
      toast.success(`Removed ${userId}`);
      const updated = await fetchOrganizationDetails(selectedOrgDetail.id);
      setSelectedOrgDetail(updated);
      void loadData();
    } else {
      toast.error("Failed to remove member");
    }
  };

  // Open Assign Runner Modal
  const openAssignRunner = async (org: OrganizationItem) => {
    setAssigningOrg(org);
    setModelSearch("");
    const initialHost = hosts[0]?.host_id || "";
    setSelectedHostId(initialHost);
    setAllowAllModels(true);
    setSelectedModels([]);
    if (initialHost) {
      const targetHost = hosts.find((h) => h.host_id === initialHost);
      if (targetHost) {
        const harnesses = await fetchRunnerReadyHarnesses(targetHost);
        setHostHarnesses(harnesses);
      }
    } else {
      setHostHarnesses([]);
    }
    setShowAssignRunnerModal(true);
  };

  // Host change in assign runner modal
  const handleAssignHostChange = async (hostId: string) => {
    setSelectedHostId(hostId);
    setAllowAllModels(true);
    setSelectedModels([]);
    const targetHost = hosts.find((h) => h.host_id === hostId);
    if (targetHost) {
      const harnesses = await fetchRunnerReadyHarnesses(targetHost);
      setHostHarnesses(harnesses);
    } else {
      setHostHarnesses([]);
    }
  };

  // Toggle model selection
  const toggleModel = (model: string) => {
    setSelectedModels((prev) =>
      prev.includes(model) ? prev.filter((m) => m !== model) : [...prev, model],
    );
  };

  // Submit Assign Runner to Division
  const handleSaveRunnerAssignment = async () => {
    if (!assigningOrg || !selectedHostId || (!allowAllModels && selectedModels.length === 0))
      return;
    setActionLoading(true);
    const modelsToAssign = allowAllModels ? null : selectedModels;
    const ok = await assignOrgToHost(selectedHostId, assigningOrg.id, modelsToAssign);
    setActionLoading(false);
    if (ok) {
      toast.success(`Runner assigned to division "${assigningOrg.name}"`);
      setShowAssignRunnerModal(false);
      void loadData();
    } else {
      toast.error("Failed to assign runner to division");
    }
  };

  // Unassign Runner from Division
  const handleUnassignRunner = async (orgId: string, hostId: string) => {
    if (!confirm("Remove this runner assignment from this division?")) return;
    setActionLoading(true);
    const ok = await unassignOrgFromHost(hostId, orgId);
    setActionLoading(false);
    if (ok) {
      toast.success("Runner removed from division");
      setAssigningOrg((org) =>
        org && org.id === orgId
          ? {
              ...org,
              assigned_hosts: org.assigned_hosts?.filter((id) => id !== hostId),
              assigned_host_details: org.assigned_host_details?.filter(
                (item) => item.host_id !== hostId,
              ),
            }
          : org,
      );
      void loadData();
    } else {
      toast.error("Failed to remove runner from division");
    }
  };

  const allAvailableModels = Array.from(new Set(hostHarnesses.flatMap((h) => h.models)));

  const filteredOrganizations = organizations.filter((org) =>
    `${org.name} ${org.description || ""} ${(org.supervisors || []).join(" ")}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const availableMembers = allUsers.filter(
    (user) => !selectedOrgDetail?.members.some((member) => member.user_id === user.id),
  );
  const modalClass =
    "h-[min(640px,calc(100vh-4rem))] !flex flex-col !rounded-xl p-0 gap-0 overflow-hidden sm:max-w-2xl";

  return (
    <PageScroll
      maxWidthClassName="max-w-none"
      clearHeader={false}
      contentClassName="px-4 md:px-8 text-foreground"
      extraBottom="2.5rem"
    >
      <header className="ui-header mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="mb-2 text-xs text-muted-foreground">
            {isAdmin ? "Administration / Organization" : "Division Management"}
          </p>
          <div className="flex items-center gap-3">
            <h1 className="settings-page-title text-2xl font-semibold tracking-tight">
              {isAdmin ? "Divisions" : "My Division"}
            </h1>
            <Badge variant="secondary" className="tabular-nums">
              {loading && organizations.length === 0 ? "…" : organizations.length}
            </Badge>
          </div>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            {isAdmin
              ? "Organize members, designate supervisors, and manage division access to Runners and models."
              : "View your division, its members, and assigned Runners."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={loading || actionLoading}
            onClick={() => void loadData()}
          >
            <RefreshCwIcon className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          {isAdmin && (
            <Button size="sm" disabled={actionLoading} onClick={() => setShowCreateOrg(true)}>
              <PlusIcon className="size-3.5" />
              Create division
            </Button>
          )}
        </div>
      </header>
      <dl className="mb-6 grid grid-cols-3 divide-x divide-border rounded-lg border border-border bg-card text-card-foreground">
        {[
          { label: "Divisions", value: organizations.length },
          {
            label: "Supervisors",
            value: new Set(organizations.flatMap((org) => org.supervisors || [])).size,
          },
          {
            label: "Assigned Runners",
            value: new Set(organizations.flatMap((org) => org.assigned_hosts || [])).size,
          },
        ].map((item) => (
          <div key={item.label} className="px-4 py-3">
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums">
              {loading && organizations.length === 0 ? "—" : item.value}
            </dd>
          </div>
        ))}
      </dl>
      <section
        className="ui-card overflow-hidden rounded-xl border border-border bg-card text-card-foreground"
        aria-label="Division directory"
      >
        <div className="flex items-center gap-3 border-b border-border p-3">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Search divisions"
              placeholder="Search divisions or supervisors…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-8 pl-9"
            />
          </div>
          <span
            className="ml-auto px-1 text-xs text-muted-foreground tabular-nums"
            aria-live="polite"
          >
            {filteredOrganizations.length} of {organizations.length}
          </span>
        </div>
        <div className="overflow-x-auto" aria-busy={loading}>
          <table className="w-full min-w-[920px] table-fixed text-sm">
            <caption className="sr-only">
              Divisions, members, supervisors, and Runner assignments
            </caption>
            <colgroup>
              <col className="w-[25%]" />
              <col className="w-24" />
              <col className="w-[20%]" />
              <col />
              <col className={isAdmin ? "w-[272px]" : "w-28"} />
            </colgroup>
            <thead className="border-b border-border bg-muted/25 text-xs text-muted-foreground">
              <tr>
                {["Division", "Members", "Supervisors", "Runners", "Actions"].map((label) => (
                  <th
                    key={label}
                    scope="col"
                    className={`px-4 py-3 font-medium ${label === "Actions" ? "text-right" : "text-left"}`}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && organizations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-muted-foreground">
                    Loading divisions…
                  </td>
                </tr>
              ) : filteredOrganizations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center">
                    <Building2Icon className="mx-auto mb-3 size-7 text-muted-foreground" />
                    <p className="font-medium">
                      {organizations.length === 0 ? "No divisions found" : "No matching divisions"}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {organizations.length === 0
                        ? isAdmin
                          ? "Create a division to organize your team and Runner access."
                          : "You are not assigned to a division."
                        : "Try another division name or supervisor."}
                    </p>
                    {search && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-4"
                        onClick={() => setSearch("")}
                      >
                        Clear search
                      </Button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredOrganizations.map((org) => (
                  <tr key={org.id} className="hover:bg-muted/30">
                    <td className="px-4 py-4">
                      <button
                        type="button"
                        className="flex max-w-full items-center gap-2 rounded text-left font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        disabled={actionLoading}
                        onClick={() => void openManageMembers(org)}
                      >
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-link/10 text-link">
                          <Building2Icon className="size-4" />
                        </span>
                        <span className="truncate">{org.name}</span>
                      </button>
                      {org.description && (
                        <p
                          className="mt-1.5 truncate text-xs text-muted-foreground"
                          title={org.description}
                        >
                          {org.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4 text-xs tabular-nums">{org.member_count}</td>
                    <td className="px-4 py-4">
                      <div className="space-y-1.5">
                        {org.supervisors?.length ? (
                          org.supervisors.map((supervisor) => (
                            <span key={supervisor} className="flex items-center gap-1.5 text-xs">
                              <ShieldCheckIcon className="size-3.5 shrink-0 text-primary" />
                              <span className="truncate" title={supervisor}>
                                {supervisor}
                              </span>
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-muted-foreground">Unassigned</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="space-y-2">
                        {org.assigned_hosts?.length ? (
                          org.assigned_hosts.map((id) => {
                            const runner = hosts.find((host) => host.host_id === id);
                            return (
                              <div key={id} className="flex items-center gap-2 text-xs">
                                <span
                                  aria-hidden="true"
                                  className={`size-1.5 shrink-0 rounded-full ${runner?.status === "online" ? "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.45)]" : "bg-muted-foreground/50"}`}
                                />
                                <span
                                  className="truncate"
                                  title={`${runner?.name || id} · ${runner ? (runner.status === "online" ? "Online" : "Offline") : "Status unavailable"}`}
                                >
                                  {runner?.name || id}
                                </span>
                                <span className="shrink-0 text-muted-foreground">
                                  {runner
                                    ? runner.status === "online"
                                      ? "Online"
                                      : "Offline"
                                    : "Unknown"}
                                </span>
                              </div>
                            );
                          })
                        ) : (
                          <span className="text-xs text-muted-foreground">No Runners assigned</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 w-24 justify-center"
                          aria-label={`Manage members of ${org.name}`}
                          disabled={actionLoading}
                          onClick={() => void openManageMembers(org)}
                        >
                          <UsersIcon className="size-3.5 text-status-green" />
                          Members
                        </Button>
                        {isAdmin && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 w-24 justify-center"
                              aria-label={`Manage Runners for ${org.name}`}
                              disabled={actionLoading}
                              onClick={() => void openAssignRunner(org)}
                            >
                              <ServerIcon className="size-3.5 text-link" />
                              Runners
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-muted-foreground hover:text-destructive"
                              aria-label={`Delete division ${org.name}`}
                              disabled={actionLoading}
                              onClick={() => void handleDeleteOrg(org)}
                            >
                              <Trash2Icon className="size-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
          {isAdmin
            ? "Manage membership and Runner access separately for each division."
            : "Your division determines the Runners and models available to your team."}
        </div>
      </section>

      <Dialog
        open={showCreateOrg}
        onOpenChange={(open) => {
          if (!actionLoading) setShowCreateOrg(open);
        }}
      >
        <DialogContent className={modalClass}>
          <DialogHeader className="shrink-0 border-b border-border p-5">
            <DialogTitle>Create division</DialogTitle>
            <DialogDescription>
              Group members under a shared organizational division.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
            <div className="ui-field space-y-2">
              <label htmlFor="division-name" className="text-sm font-medium">
                Division name
              </label>
              <Input
                id="division-name"
                placeholder="e.g. Engineering"
                value={newOrgName}
                disabled={actionLoading}
                onChange={(event) => setNewOrgName(event.target.value)}
              />
            </div>
            <div className="ui-field space-y-2">
              <label htmlFor="division-description" className="text-sm font-medium">
                Description <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Input
                id="division-description"
                placeholder="What this division is responsible for"
                value={newOrgDesc}
                disabled={actionLoading}
                onChange={(event) => setNewOrgDesc(event.target.value)}
              />
            </div>
          </div>
          <footer className="flex shrink-0 justify-end gap-2 border-t border-border p-4">
            <Button
              variant="outline"
              disabled={actionLoading}
              onClick={() => setShowCreateOrg(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => void handleCreateOrg()}
              disabled={actionLoading || !newOrgName.trim()}
            >
              {actionLoading ? "Creating…" : "Create division"}
            </Button>
          </footer>
        </DialogContent>
      </Dialog>

      <Dialog
        open={showMembersModal}
        onOpenChange={(open) => {
          if (!actionLoading) setShowMembersModal(open);
        }}
      >
        <DialogContent className={modalClass}>
          <DialogHeader className="shrink-0 border-b border-border p-5">
            <DialogTitle>Members of {selectedOrgDetail?.name}</DialogTitle>
            <DialogDescription>
              {isAdmin
                ? "Manage division membership and designate supervisors."
                : "View division members and add people to your team."}
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
            <section aria-label="Add division member" className="space-y-3">
              <h2 className="text-sm font-semibold">Add member</h2>
              {availableMembers.length > 0 ? (
                <div className="flex flex-wrap items-end gap-2">
                  <div className="min-w-40 flex-1">
                    <label htmlFor="division-new-member" className="mb-2 block text-xs font-medium">
                      Member
                    </label>
                    <Select
                      value={newMemberUsername}
                      onValueChange={setNewMemberUsername}
                      disabled={actionLoading}
                    >
                      <SelectTrigger id="division-new-member" className="w-full">
                        <SelectValue placeholder="Choose a member" />
                      </SelectTrigger>
                      <SelectContent position="popper" align="start">
                        {availableMembers.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.id}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {isAdmin && (
                    <div className="w-36">
                      <label htmlFor="division-new-role" className="mb-2 block text-xs font-medium">
                        Role
                      </label>
                      <Select
                        value={newMemberRole}
                        onValueChange={setNewMemberRole}
                        disabled={actionLoading}
                      >
                        <SelectTrigger id="division-new-role" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper" align="start">
                          <SelectItem value="member">Member</SelectItem>
                          <SelectItem value="supervisor">Supervisor</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <Button
                    size="sm"
                    className="h-8"
                    disabled={actionLoading || !newMemberUsername}
                    onClick={() => void handleAddMember()}
                  >
                    Add member
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No additional members available.</p>
              )}
            </section>
            <section className="border-t border-border pt-5" aria-label="Division members">
              <div className="mb-3 flex items-center gap-2">
                <h2 className="text-sm font-semibold">Members</h2>
                <Badge variant="secondary">{selectedOrgDetail?.members.length || 0}</Badge>
              </div>
              <div className="divide-y divide-border rounded-lg border border-border">
                {selectedOrgDetail?.members.length === 0 ? (
                  <p className="p-5 text-sm text-muted-foreground">
                    No members in this division yet.
                  </p>
                ) : (
                  selectedOrgDetail?.members.map((member) => (
                    <div
                      key={member.user_id}
                      className="flex flex-wrap items-center justify-between gap-3 p-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          aria-hidden="true"
                          className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-xs text-muted-foreground"
                        >
                          {member.user_id.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="break-words text-sm font-medium">{member.user_id}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {member.role === "supervisor" ? "Supervisor" : "Member"}
                          </p>
                        </div>
                      </div>
                      {isAdmin && (
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={actionLoading}
                            onClick={() => void handleToggleSupervisor(member.user_id, member.role)}
                            aria-label={`${member.role === "supervisor" ? "Demote" : "Promote"} ${member.user_id}`}
                          >
                            {member.role === "supervisor" ? "Make member" : "Make supervisor"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-muted-foreground hover:text-destructive"
                            aria-label={`Remove member ${member.user_id}`}
                            disabled={actionLoading}
                            onClick={() => void handleRemoveMember(member.user_id)}
                          >
                            <Trash2Icon className="size-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
          <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-border p-4">
            <span className="text-xs text-muted-foreground">
              Membership changes are saved immediately.
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={actionLoading}
              onClick={() => setShowMembersModal(false)}
            >
              Done
            </Button>
          </footer>
        </DialogContent>
      </Dialog>

      <Dialog
        open={showAssignRunnerModal}
        onOpenChange={(open) => {
          if (!actionLoading) setShowAssignRunnerModal(open);
        }}
      >
        <DialogContent className={modalClass}>
          <DialogHeader className="shrink-0 border-b border-border p-5">
            <DialogTitle>Runners for {assigningOrg?.name}</DialogTitle>
            <DialogDescription>
              Assign Runners and choose the models this division can use.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
            <section aria-label="Assigned Runners">
              <h2 className="mb-3 text-sm font-semibold">Assigned Runners</h2>
              <div className="divide-y divide-border rounded-lg border border-border">
                {assigningOrg?.assigned_hosts?.length ? (
                  assigningOrg.assigned_hosts.map((id) => {
                    const host = hosts.find((item) => item.host_id === id);
                    const models = assigningOrg.assigned_host_details?.find(
                      (item) => item.host_id === id,
                    )?.allowed_models;
                    return (
                      <div key={id} className="flex items-center justify-between gap-3 p-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{host?.name || id}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {models == null
                              ? "All models"
                              : models.length === 0
                                ? "No models allowed"
                                : `${models.length} allowed models`}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive"
                          disabled={actionLoading}
                          onClick={() => {
                            if (assigningOrg) void handleUnassignRunner(assigningOrg.id, id);
                          }}
                          aria-label={`Remove Runner ${host?.name || id}`}
                        >
                          Remove
                        </Button>
                      </div>
                    );
                  })
                ) : (
                  <p className="p-4 text-sm text-muted-foreground">No Runners assigned.</p>
                )}
              </div>
            </section>
            <section
              className="space-y-4 border-t border-border pt-5"
              aria-label="Runner allocation"
            >
              <div className="ui-field space-y-2">
                <label htmlFor="division-runner" className="text-sm font-medium">
                  Runner
                </label>
                <Select
                  value={selectedHostId}
                  onValueChange={(value) => void handleAssignHostChange(value)}
                  disabled={actionLoading || hosts.length === 0}
                >
                  <SelectTrigger id="division-runner" className="w-full">
                    <SelectValue placeholder="Choose a Runner" />
                  </SelectTrigger>
                  <SelectContent position="popper" align="start">
                    {hosts.map((host) => (
                      <SelectItem key={host.host_id} value={host.host_id}>
                        {host.name} · {host.status === "online" ? "Online" : "Offline"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {hosts.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Connect a Runner before assigning access.
                  </p>
                )}
              </div>
              <fieldset disabled={actionLoading} className="space-y-3">
                <legend className="mb-3 text-sm font-medium">Model access</legend>
                <div className="flex flex-wrap gap-4">
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="division-model-policy"
                      checked={allowAllModels}
                      onChange={() => setAllowAllModels(true)}
                      className="size-4 accent-primary"
                    />
                    All models
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="division-model-policy"
                      checked={!allowAllModels}
                      onChange={() => setAllowAllModels(false)}
                      className="size-4 accent-primary"
                    />
                    Selected models
                  </label>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Supervisors can delegate access within this division’s model policy.
                </p>
                {!allowAllModels && (
                  <div className="space-y-3">
                    <Input
                      aria-label="Search allowed models"
                      placeholder="Search models…"
                      value={modelSearch}
                      onChange={(event) => setModelSearch(event.target.value)}
                    />
                    <div className="max-h-48 divide-y divide-border overflow-y-auto rounded-md border border-border">
                      {allAvailableModels
                        .filter((model) =>
                          model.toLowerCase().includes(modelSearch.trim().toLowerCase()),
                        )
                        .map((model) => (
                          <label
                            key={model}
                            className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-muted/30"
                          >
                            <input
                              type="checkbox"
                              checked={selectedModels.includes(model)}
                              onChange={() => toggleModel(model)}
                              className="size-4 shrink-0 accent-primary"
                            />
                            <span className="break-all font-mono text-xs">{model}</span>
                          </label>
                        ))}
                      {allAvailableModels.length === 0 && (
                        <p className="p-4 text-sm text-muted-foreground">
                          No models detected on this Runner.
                        </p>
                      )}
                    </div>
                    {selectedModels.length === 0 && (
                      <p className="text-xs text-muted-foreground">
                        Select at least one model, or choose All models.
                      </p>
                    )}
                  </div>
                )}
              </fieldset>
            </section>
          </div>
          <footer className="flex shrink-0 justify-end gap-2 border-t border-border p-4">
            <Button
              variant="outline"
              disabled={actionLoading}
              onClick={() => setShowAssignRunnerModal(false)}
            >
              Cancel
            </Button>
            <Button
              disabled={
                actionLoading || !selectedHostId || (!allowAllModels && selectedModels.length === 0)
              }
              onClick={() => void handleSaveRunnerAssignment()}
            >
              {actionLoading ? "Saving…" : "Save assignment"}
            </Button>
          </footer>
        </DialogContent>
      </Dialog>
    </PageScroll>
  );
}
