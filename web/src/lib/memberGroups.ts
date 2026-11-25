/** Division membership determines each row's role within the directory hierarchy. */
import type { AccountListEntry } from "@/lib/accountsApi";

export type DirectoryRole = "admin" | "supervisor" | "member";
export interface MemberGroup {
  id: string;
  label: string;
  divisionId: string | null;
  roles: { role: DirectoryRole; label: string; members: AccountListEntry[] }[];
}
interface GroupOptions {
  isAdmin: boolean;
  managedDivisionIds: ReadonlySet<string>;
  division: string;
  role: string;
  search: string;
}
const roleLabels: Record<DirectoryRole, string> = {
  admin: "Global Admins",
  supervisor: "Supervisors",
  member: "Members",
};
export function isDivisionSupervisor(role: string): boolean {
  return ["supervisor", "admin", "lead"].includes(role);
}

export function groupMembers(
  users: readonly AccountListEntry[],
  options: GroupOptions,
): MemberGroup[] {
  const groups = new Map<string, MemberGroup>();
  const query = options.search.trim().toLowerCase();
  const add = (
    user: AccountListEntry,
    id: string,
    label: string,
    divisionId: string | null,
    role: DirectoryRole,
    searchText = "",
  ) => {
    if (options.role !== "all" && options.role !== role) return;
    if (query && !`${user.id} ${label} ${searchText}`.toLowerCase().includes(query)) return;
    let group = groups.get(id);
    if (!group) {
      group = { id, label, divisionId, roles: [] };
      groups.set(id, group);
    }
    let subgroup = group.roles.find((entry) => entry.role === role);
    if (!subgroup) {
      subgroup = { role, label: roleLabels[role], members: [] };
      group.roles.push(subgroup);
    }
    if (!subgroup.members.some((member) => member.id === user.id)) subgroup.members.push(user);
  };
  for (const user of users) {
    if (user.is_admin) {
      if (
        options.isAdmin &&
        (options.division === "all" ||
          user.organizations?.some((org) => org.id === options.division))
      ) {
        add(
          user,
          "administrators",
          "Global Admins",
          null,
          "admin",
          user.organizations?.map((org) => org.name).join(" "),
        );
      }
      continue;
    }
    const memberships = user.organizations || [];
    if (memberships.length === 0) {
      if (options.isAdmin && options.division === "all")
        add(user, "unassigned", "No division", null, "member");
      continue;
    }
    for (const membership of memberships) {
      if (!options.isAdmin && !options.managedDivisionIds.has(membership.id)) continue;
      if (options.division !== "all" && options.division !== membership.id) continue;
      add(
        user,
        `division:${membership.id}`,
        membership.name,
        membership.id,
        isDivisionSupervisor(membership.role) ? "supervisor" : "member",
      );
    }
  }
  const rank = (group: MemberGroup) =>
    group.id === "administrators" ? 0 : group.id === "unassigned" ? 2 : 1;
  const roleRank: Record<DirectoryRole, number> = { admin: 0, supervisor: 1, member: 2 };
  return [...groups.values()]
    .sort((left, right) => rank(left) - rank(right) || left.label.localeCompare(right.label))
    .map((group) => ({
      ...group,
      roles: group.roles
        .sort((left, right) => roleRank[left.role] - roleRank[right.role])
        .map((role) => ({
          ...role,
          members: role.members.sort((left, right) => left.id.localeCompare(right.id)),
        })),
    }));
}
