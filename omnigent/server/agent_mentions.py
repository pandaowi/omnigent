"""Validation for explicit registered-agent invitations from a composer."""

from __future__ import annotations

import re

from omnigent.errors import ErrorCode, OmnigentError
from omnigent.spec import AgentSpec

AGENT_MENTION_LABEL = "omnigent.agent_mention"


def validate_agent_mention(
    spec: AgentSpec, *, parent_session_id: str | None, sub_agent_name: str | None
) -> None:
    """An invitation binds an individual registered agent beneath an authorized parent."""
    if not parent_session_id or sub_agent_name is not None:
        raise OmnigentError(
            "Agent invitations require a parent chat", code=ErrorCode.INVALID_INPUT
        )
    text = f"{spec.instructions or ''}\n{spec.description or ''}"
    if (
        spec.params.get("squad")
        or "team" in (spec.name or "").lower()
        or re.search(
            r"## Team Members & Responsibilities|### Role \d+:|multi-role agent team", text, re.I
        )
    ):
        raise OmnigentError(
            "Mention an individual agent, not a team", code=ErrorCode.INVALID_INPUT
        )
