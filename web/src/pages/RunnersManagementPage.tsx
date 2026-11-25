/** Runner directory and administrator-managed division and member access. */

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "@/lib/routing";
import {
  AlertCircleIcon,
  Building2Icon,
  RefreshCwIcon,
  SearchIcon,
  ServerIcon,
  SlidersHorizontalIcon,
  UsersIcon,
} from "lucide-react";
import { toast } from "sonner";
import { PageScroll } from "@/components/PageScroll";
import { ComposerAgentIcon } from "@/components/ComposerAgentIcon";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { nativeCodingAgentForHarness } from "@/lib/nativeCodingAgents";
import {
  type HostItem,
  type HostAssignments,
  type OrganizationItem,
  fetchHostsList,
  fetchHostAssignments,
  unassignUserFromHost,
  assignOrgToHost,
  unassignOrgFromHost,
  fetchOrganizations,
} from "@/lib/runnersApi";

function RunnerStatus({ status }: { status: HostItem["status"] }) {
  const online = status === "online";
  return (
    <span
      className={`inline-flex items-center gap-2 text-xs ${online ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"}`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${online ? "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.45)]" : "bg-muted-foreground/50"}`}
      />
      {online ? "Online" : "Offline"}
    </span>
  );
}

function ModelAccess({ models }: { models?: string[] | null }) {
  return (
    <span className="text-xs text-muted-foreground" title={models?.join(", ")}>
      {models == null
        ? "All models"
        : models.length === 0
          ? "No models allowed"
          : `${models.length} allowed ${models.length === 1 ? "model" : "models"}`}
    </span>
  );
}

export function RunnersManagementPage() {
  const navigate = useNavigate();
  const isAdmin = useIsAdmin();
  const [hosts, setHosts] = useState<HostItem[]>([]);
  const [organizations, setOrganizations] = useState<OrganizationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [selectedHost, setSelectedHost] = useState<HostItem | null>(null);
  const [assignments, setAssignments] = useState<HostAssignments | null>(null);
  const [assignmentsLoading, setAssignmentsLoading] = useState(false);
  const [assignmentsError, setAssignmentsError] = useState(false);
  const [assignOrgId, setAssignOrgId] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const activeHostId = useRef<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [fetchedHosts, fetchedOrgs] = await Promise.all([
        fetchHostsList(),
        fetchOrganizations(),
      ]);
      setHosts(fetchedHosts);
      setOrganizations(fetchedOrgs);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) void loadData();
  }, [isAdmin, loadData]);

  const loadAssignments = async (hostId: string) => {
    setAssignmentsLoading(true);
    setAssignmentsError(false);
    try {
      const data = await fetchHostAssignments(hostId);
      if (activeHostId.current !== hostId) return;
      if (data === null) throw new Error("Assignments unavailable");
      setAssignments(data);
    } catch {
      if (activeHostId.current === hostId) setAssignmentsError(true);
    } finally {
      if (activeHostId.current === hostId) setAssignmentsLoading(false);
    }
  };

  const openHostAssignments = (host: HostItem) => {
    activeHostId.current = host.host_id;
    setSelectedHost(host);
    setAssignments(null);
    setAssignOrgId("");
    void loadAssignments(host.host_id);
  };

  const closeAssignments = () => {
    if (actionLoading) return;
    activeHostId.current = null;
    setSelectedHost(null);
  };

  const updateAssignment = async (action: () => Promise<boolean>, message: string) => {
    if (!selectedHost || actionLoading) return;
    const hostId = selectedHost.host_id;
    setActionLoading(true);
    try {
      if (!(await action())) throw new Error("Update failed");
      toast.success(message);
      setAssignOrgId("");
      await loadAssignments(hostId);
    } catch {
      toast.error("Could not update Runner access. Please try again.");
    } finally {
      setActionLoading(false);
    }
  };

  const filteredHosts = hosts.filter(
    (host) =>
      (status === "all" || host.status === status) &&
      `${host.name} ${host.owner} ${host.host_id}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const availableDivisions = organizations.filter(
    (org) => !assignments?.organizations.some((assigned) => assigned.organization_id === org.id),
  );
  const onlineCount = hosts.filter((host) => host.status === "online").length;

  if (!isAdmin)
    return (
      <PageScroll contentClassName="px-4 md:px-8 text-foreground">
        <h1 className="settings-page-title text-2xl font-semibold">Runners</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Admin privileges required to manage runners.
        </p>
      </PageScroll>
    );

  return (
    <PageScroll
      maxWidthClassName="max-w-none"
      clearHeader={false}
      contentClassName="px-4 md:px-8 text-foreground"
      extraBottom="2.5rem"
    >
      <header className="ui-header mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="mb-2 text-xs text-muted-foreground">Administration / Infrastructure</p>
          <div className="flex items-center gap-3">
            <h1 className="settings-page-title text-2xl font-semibold tracking-tight">Runners</h1>
            <Badge variant="secondary" className="tabular-nums">
              {loading && hosts.length === 0 ? "…" : hosts.length}
            </Badge>
          </div>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Manage connected Runners and the people and divisions that can use them.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadData()} disabled={loading}>
          <RefreshCwIcon className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </header>
      <dl className="mb-6 grid grid-cols-3 divide-x divide-border rounded-lg border border-border bg-card text-card-foreground">
        {[
          { label: "Runners", value: hosts.length },
          { label: "Online", value: onlineCount },
          { label: "Offline", value: hosts.length - onlineCount },
        ].map((item) => (
          <div key={item.label} className="px-4 py-3">
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums">
              {loading && hosts.length === 0 ? "—" : item.value}
            </dd>
          </div>
        ))}
      </dl>
      {loadError && (
        <div
          role="alert"
          className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-destructive/30 p-4 text-sm text-destructive"
        >
          <span className="flex items-center gap-2">
            <AlertCircleIcon className="size-4" />
            Could not load Runners.
          </span>
          <Button variant="ghost" size="sm" onClick={() => void loadData()}>
            Retry
          </Button>
        </div>
      )}
      <section
        className="ui-card overflow-hidden rounded-xl border border-border bg-card text-card-foreground"
        aria-label="Runner directory"
      >
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <div className="relative min-w-48 flex-1 sm:max-w-sm">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Search Runners"
              placeholder="Search Runners or owners…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-8 pl-9"
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger aria-label="Filter Runner status" className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="online">Online</SelectItem>
              <SelectItem value="offline">Offline</SelectItem>
            </SelectContent>
          </Select>
          <span
            className="ml-auto px-1 text-xs text-muted-foreground tabular-nums"
            aria-live="polite"
          >
            {filteredHosts.length} of {hosts.length}
          </span>
        </div>
        <div className="overflow-x-auto" aria-busy={loading}>
          <table className="w-full min-w-[760px] table-fixed text-sm">
            <caption className="sr-only">Runner connections, owners, and access settings</caption>
            <colgroup>
              <col className="w-[34%]" />
              <col className="w-28" />
              <col className="w-[18%]" />
              <col />
              <col className="w-32" />
            </colgroup>
            <thead className="border-b border-border bg-muted/25 text-xs text-muted-foreground">
              <tr>
                {["Runner", "Status", "Owner", "Reported harnesses", "Actions"].map((label) => (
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
              {loading && hosts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-muted-foreground">
                    Loading Runners…
                  </td>
                </tr>
              ) : filteredHosts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center">
                    <ServerIcon className="mx-auto mb-3 size-7 text-muted-foreground" />
                    <p className="font-medium">
                      {hosts.length === 0 ? "No Runners connected" : "No matching Runners"}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {hosts.length === 0
                        ? "Connect a Runner to make it available here."
                        : "Try another name, owner, or status."}
                    </p>
                    {hosts.length > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-4"
                        onClick={() => {
                          setQuery("");
                          setStatus("all");
                        }}
                      >
                        Clear filters
                      </Button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredHosts.map((host) => {
                  const reported = [
                    ...new Set(
                      Object.entries(host.configured_harnesses || {})
                        .filter(([, ready]) => ready === true)
                        .map(([key]) => nativeCodingAgentForHarness(key)?.harness || key),
                    ),
                  ];
                  return (
                    <tr key={host.host_id} className="hover:bg-muted/30">
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          className="flex max-w-full items-center gap-2 rounded text-left font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          onClick={() => openHostAssignments(host)}
                        >
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-link/10 text-link">
                            <ServerIcon className="size-4" />
                          </span>
                          <span className="truncate">{host.name}</span>
                        </button>
                        <p
                          className="mt-1.5 truncate font-mono text-xs text-muted-foreground"
                          title={host.host_id}
                        >
                          {host.host_id}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <RunnerStatus status={host.status} />
                      </td>
                      <td className="break-words px-4 py-4 text-xs">{host.owner || "—"}</td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-2">
                          {reported.length === 0 ? (
                            <span className="text-xs text-muted-foreground">Not reported</span>
                          ) : (
                            reported.map((harness) => (
                              <span
                                key={harness}
                                className="inline-flex items-center gap-1.5 text-xs"
                              >
                                <ComposerAgentIcon agent={{ name: harness, harness }} />
                                {nativeCodingAgentForHarness(harness)?.displayName || harness}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 w-24 justify-center"
                          onClick={() => openHostAssignments(host)}
                          aria-label={`Manage access for ${host.name}`}
                        >
                          <SlidersHorizontalIcon className="size-3.5 text-link" />
                          Access
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
          Status reflects the latest refresh. Open a Runner to manage its access assignments.
        </div>
      </section>

      <Dialog
        open={selectedHost !== null}
        onOpenChange={(open) => {
          if (!open) closeAssignments();
        }}
      >
        <DialogContent className="h-[min(640px,calc(100vh-4rem))] !flex flex-col !rounded-xl p-0 gap-0 overflow-hidden sm:max-w-2xl">
          <DialogHeader className="shrink-0 border-b border-border p-5">
            <DialogTitle className="break-words pr-6 text-lg font-semibold">
              {selectedHost?.name}
            </DialogTitle>
            <DialogDescription>
              Manage division and direct member access to this Runner.
            </DialogDescription>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
              <RunnerStatus status={selectedHost?.status || "offline"} />
              <span className="min-w-0 break-all font-mono text-xs text-muted-foreground">
                {selectedHost?.host_id}
              </span>
            </div>
          </DialogHeader>
          <div
            className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5"
            aria-busy={assignmentsLoading}
          >
            {assignmentsLoading ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Loading access assignments…
              </p>
            ) : assignmentsError ? (
              <div role="alert" className="space-y-3 rounded-lg border border-destructive/30 p-4">
                <p className="text-sm text-destructive">Could not load Runner assignments.</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (selectedHost) void loadAssignments(selectedHost.host_id);
                  }}
                >
                  Retry assignments
                </Button>
              </div>
            ) : (
              assignments && (
                <>
                  <section aria-labelledby="runner-divisions-heading">
                    <div className="mb-3 flex items-center gap-2">
                      <Building2Icon className="size-4 text-link" />
                      <h2 id="runner-divisions-heading" className="text-sm font-semibold">
                        Division access
                      </h2>
                      <Badge variant="secondary">{assignments.organizations.length}</Badge>
                    </div>
                    <p className="mb-3 text-xs text-muted-foreground">
                      Members of assigned divisions can use this Runner under their model
                      permissions.
                    </p>
                    <div className="divide-y divide-border rounded-lg border border-border">
                      {assignments.organizations.length === 0 ? (
                        <p className="p-4 text-sm text-muted-foreground">No divisions assigned.</p>
                      ) : (
                        assignments.organizations.map((org) => (
                          <div
                            key={org.organization_id}
                            className="flex items-center justify-between gap-3 p-3"
                          >
                            <div className="min-w-0">
                              <p className="break-words text-sm font-medium">{org.name}</p>
                              <ModelAccess models={org.allowed_models} />
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="shrink-0 text-destructive"
                              disabled={actionLoading}
                              aria-label={`Remove division ${org.name}`}
                              onClick={() => {
                                if (selectedHost)
                                  void updateAssignment(
                                    () =>
                                      unassignOrgFromHost(
                                        selectedHost.host_id,
                                        org.organization_id,
                                      ),
                                    "Division access removed",
                                  );
                              }}
                            >
                              Remove
                            </Button>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="mt-4">
                      <label htmlFor="runner-division" className="mb-2 block text-xs font-medium">
                        Assign a division
                      </label>
                      {availableDivisions.length > 0 ? (
                        <div className="flex items-center gap-2">
                          <Select
                            value={assignOrgId}
                            onValueChange={setAssignOrgId}
                            disabled={actionLoading}
                          >
                            <SelectTrigger id="runner-division" className="min-w-0 flex-1">
                              <SelectValue placeholder="Choose a division" />
                            </SelectTrigger>
                            <SelectContent position="popper" align="start">
                              {availableDivisions.map((org) => (
                                <SelectItem key={org.id} value={org.id}>
                                  {org.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            className="h-8"
                            disabled={!assignOrgId || actionLoading}
                            onClick={() => {
                              if (selectedHost)
                                void updateAssignment(
                                  () => assignOrgToHost(selectedHost.host_id, assignOrgId),
                                  "Division assigned to Runner",
                                );
                            }}
                          >
                            Assign division
                          </Button>
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          {organizations.length === 0
                            ? "Create a division in Settings → Divisions first."
                            : "All available divisions are already assigned."}
                        </p>
                      )}
                    </div>
                  </section>
                  <section
                    className="border-t border-border pt-5"
                    aria-labelledby="runner-members-heading"
                  >
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <UsersIcon className="size-4 text-status-green" />
                      <h2 id="runner-members-heading" className="text-sm font-semibold">
                        Direct member access
                      </h2>
                      <Badge variant="secondary">{assignments.users.length}</Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="ml-auto"
                        disabled={actionLoading}
                        onClick={() => {
                          closeAssignments();
                          navigate("/settings/members");
                        }}
                      >
                        Manage members
                      </Button>
                    </div>
                    <p className="mb-3 text-xs text-muted-foreground">
                      Direct assignments are separate from access inherited through divisions.
                      Removing one does not remove division access.
                    </p>
                    <div className="divide-y divide-border rounded-lg border border-border">
                      {assignments.users.length === 0 ? (
                        <p className="p-4 text-sm text-muted-foreground">
                          No direct member assignments.
                        </p>
                      ) : (
                        assignments.users.map((user) => (
                          <div
                            key={user.user_id}
                            className="flex items-center justify-between gap-3 p-3"
                          >
                            <div className="min-w-0">
                              <p className="break-words text-sm font-medium">{user.user_id}</p>
                              <ModelAccess models={user.allowed_models} />
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="shrink-0 text-destructive"
                              disabled={actionLoading}
                              aria-label={`Remove member ${user.user_id}`}
                              onClick={() => {
                                if (selectedHost)
                                  void updateAssignment(
                                    () => unassignUserFromHost(selectedHost.host_id, user.user_id),
                                    "Direct member access removed",
                                  );
                              }}
                            >
                              Remove
                            </Button>
                          </div>
                        ))
                      )}
                    </div>
                  </section>
                </>
              )
            )}
          </div>
          <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-border p-4">
            <span className="text-xs text-muted-foreground">
              Access changes are saved immediately.
            </span>
            <Button variant="outline" size="sm" disabled={actionLoading} onClick={closeAssignments}>
              Done
            </Button>
          </footer>
        </DialogContent>
      </Dialog>
    </PageScroll>
  );
}
