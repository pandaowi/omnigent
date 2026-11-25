"""Division use grants remain separate from ownership of agent code."""

from __future__ import annotations

from omnigent.entities import Agent
from omnigent.server.organization_store import OrganizationStore, get_organization_store


def division_agent_access(
    agent: Agent, user_id: str | None, store: OrganizationStore | None = None
) -> tuple[bool, bool]:
    """Return (division-managed, allowed) for a non-owner user-agent consumer."""
    if getattr(agent, "kind", None) != "user" or agent.created_by == user_id:
        return False, False
    return (store or get_organization_store()).agent_division_access(agent.id, user_id)
