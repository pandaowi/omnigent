import { describe, expect, it } from "vitest";
import type { AccountListEntry } from "./accountsApi";
import { groupMembers } from "./memberGroups";

const membership = (id: string, role = "member") => ({ id, name: id, role });
const user = (
  id: string,
  organizations: AccountListEntry["organizations"] = [],
  is_admin = false,
): AccountListEntry => ({
  id,
  organizations,
  is_admin,
  created_at: null,
  last_login_at: null,
  has_password: true,
});
const options = {
  isAdmin: true,
  managedDivisionIds: new Set<string>(),
  division: "all",
  role: "all",
  search: "",
};
const users = [
  user("owner", [membership("Engineering"), membership("Finance")], true),
  user("shared", [membership("Engineering"), membership("Finance", "supervisor")]),
  user("lead", [membership("Engineering", "lead")]),
  user("unassigned"),
];

describe("member directory groups", () => {
  it("orders administrators, divisions and unassigned accounts with local roles", () => {
    const groups = groupMembers(users, options);
    expect(groups.map((group) => group.label)).toEqual([
      "Global Admins",
      "Engineering",
      "Finance",
      "No division",
    ]);
    expect(groups[0].roles[0].members.map((member) => member.id)).toEqual(["owner"]);
    expect(
      groups[1].roles.map((role) => [role.role, role.members.map((member) => member.id)]),
    ).toEqual([
      ["supervisor", ["lead"]],
      ["member", ["shared"]],
    ]);
    expect(groups[2].roles[0].role).toBe("supervisor");
  });
  it("filters role within the selected division", () => {
    expect(
      groupMembers(users, {
        ...options,
        division: "Engineering",
        role: "member",
      })[0].roles[0].members.map((member) => member.id),
    ).toEqual(["shared"]);
  });
  it("matches division searches without including unrelated memberships", () => {
    expect(
      groupMembers(users, { ...options, search: "finance" }).map((group) => group.label),
    ).toEqual(["Global Admins", "Finance"]);
  });
  it("restricts supervisors to managed divisions and hides administrators and unassigned accounts", () => {
    const groups = groupMembers(users, {
      ...options,
      isAdmin: false,
      managedDivisionIds: new Set(["Engineering"]),
    });
    expect(groups.map((group) => group.label)).toEqual(["Engineering"]);
    expect(groups[0].roles.flatMap((role) => role.members.map((member) => member.id))).toEqual([
      "lead",
      "shared",
    ]);
    expect(groupMembers(users, { ...options, isAdmin: false })).toEqual([]);
  });
});
