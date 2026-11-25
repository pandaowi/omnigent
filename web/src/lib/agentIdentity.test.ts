import { describe, expect, it } from "vitest";
import { toAgentIdentifier } from "./agentIdentity";

describe("agent identifiers", () => {
  it.each(["Research Agent", "研究助手", "🤖", "Équipe"])("accepts display name %s", (name) => {
    expect(toAgentIdentifier(name)).toMatch(/^[a-zA-Z0-9_-]+$/);
    expect(toAgentIdentifier(name)).toBe(toAgentIdentifier(name));
  });
  it("leaves an empty name invalid", () => expect(toAgentIdentifier("  ")).toBe(""));
});
