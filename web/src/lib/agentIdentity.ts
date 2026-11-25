/** Generate an internal identifier while accepting names in any writing system. */
export function toAgentIdentifier(displayName: string): string {
  const name = displayName.trim();
  if (!name) return "";
  return (
    name
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .replace(/\s+/g, "_")
      .replace(/[^a-zA-Z0-9_-]/g, "") ||
    `agent_${Array.from(name)
      .map((character) => character.codePointAt(0)!.toString(16))
      .join("_")}`
  );
}
