import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2Icon, UsersIcon } from "lucide-react";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { authenticatedFetch } from "@/lib/identity";
import { apiErrorFromResponse } from "@/lib/sessionsApi";
import { listUsers } from "@/lib/accountsApi";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

async function assignmentAccess(
  agentId: string,
  kind: "divisions" | "users",
  ids?: string[],
): Promise<string[]> {
  const field = kind === "users" ? "user_ids" : "division_ids";
  const response = await authenticatedFetch(
    `/v1/agents/${encodeURIComponent(agentId)}/${kind}`,
    ids === undefined
      ? undefined
      : {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ [field]: ids }),
        },
  );
  if (!response.ok) throw await apiErrorFromResponse(response);
  const body = await response.json();
  return body[field];
}

export function AgentDivisionAccess({ agentId }: { agentId: string }) {
  const isAdmin = useIsAdmin();
  if (!isAdmin) return null;
  return (
    <div className="flex flex-wrap gap-2 border-t border-border pt-3">
      <AgentAccessAssignment agentId={agentId} kind="divisions" />
      <AgentAccessAssignment agentId={agentId} kind="users" />
    </div>
  );
}

function AgentAccessAssignment({
  agentId,
  kind,
}: {
  agentId: string;
  kind: "divisions" | "users";
}) {
  const isUsers = kind === "users";
  const label = isUsers ? "User" : "Division";
  const isAdmin = useIsAdmin();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const divisions = useQuery({
    queryKey: ["agent-assignment-options", kind],
    queryFn: async (): Promise<{ id: string; name: string }[]> => {
      if (isUsers) {
        const users = await listUsers();
        if (users === null) throw new Error("Could not load users");
        return users.map((user) => ({ id: user.id, name: user.id }));
      }
      const response = await authenticatedFetch("/v1/organizations");
      if (!response.ok) throw await apiErrorFromResponse(response);
      return (await response.json()).organizations;
    },
    enabled: isAdmin && open,
  });
  const access = useQuery({
    queryKey: ["agent-assignment", kind, agentId],
    queryFn: () => assignmentAccess(agentId, kind),
    enabled: isAdmin && open,
  });
  useEffect(() => {
    if (open && access.data) setSelected(access.data);
  }, [open, access.data]);
  const save = useMutation({
    mutationFn: () => assignmentAccess(agentId, kind, selected),
    onSuccess: (ids) => {
      client.setQueryData(["agent-assignment", kind, agentId], ids);
      for (const key of [
        "settings-agents",
        "available-agents-catalog",
        "available-agents",
        "conversations",
      ]) {
        void client.invalidateQueries({ queryKey: [key] });
      }
      setOpen(false);
    },
  });
  if (!isAdmin) return null;
  const loading = divisions.isPending || access.isPending;
  return (
    <div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          save.reset();
          setOpen(true);
        }}
      >
        {isUsers ? (
          <UsersIcon className="size-3.5 text-status-green" />
        ) : (
          <Building2Icon className="size-3.5 text-link" />
        )}{" "}
        Assign {kind}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!save.isPending) setOpen(value);
        }}
      >
        <DialogContent className="h-[min(640px,calc(100vh-4rem))] !flex flex-col !rounded-xl p-0 gap-0 overflow-hidden">
          <DialogHeader className="shrink-0 border-b border-border p-5">
            <DialogTitle>{label} access</DialogTitle>
            <DialogDescription>
              {isUsers
                ? "Selected users can use this agent or squad without division membership."
                : "Members of selected divisions can use this agent or squad."}{" "}
              Configuration remains managed by its administrator.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-4">
            <p className="text-xs text-muted-foreground">
              Existing Runner, model, and workspace permissions still apply. Clear all selections to
              revoke {kind} access.
            </p>
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading {kind}…</p>
            ) : divisions.isError || access.isError ? (
              <div role="alert">
                Could not load {label.toLowerCase()} access.{" "}
                <Button
                  variant="link"
                  onClick={() => {
                    void divisions.refetch();
                    void access.refetch();
                  }}
                >
                  Retry
                </Button>
              </div>
            ) : divisions.data?.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {isUsers
                  ? "No users available."
                  : "Create a division first in Settings → Divisions."}
              </p>
            ) : (
              <fieldset className="divide-y divide-border rounded-lg border border-border">
                <legend className="sr-only">Assigned {kind}</legend>
                {divisions.data?.map((division) => (
                  <label
                    key={division.id}
                    className="flex items-center gap-3 p-3 text-sm cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(division.id)}
                      disabled={save.isPending}
                      onChange={(event) =>
                        setSelected((ids) =>
                          event.target.checked
                            ? [...ids, division.id]
                            : ids.filter((id) => id !== division.id),
                        )
                      }
                      className="size-4 accent-primary"
                    />
                    <span>{division.name}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {save.isError && (
              <p role="alert" className="text-sm text-destructive">
                {save.error.message}
              </p>
            )}
          </div>
          <footer className="shrink-0 flex items-center justify-end gap-2 border-t border-border p-4">
            <Button variant="ghost" disabled={save.isPending} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={loading || divisions.isError || access.isError || save.isPending}
              loading={save.isPending}
              onClick={() => save.mutate()}
            >
              Save access
            </Button>
          </footer>
        </DialogContent>
      </Dialog>
    </div>
  );
}
