"""Agent invitations are individual child launches, not team execution."""

import pytest

from omnigent.errors import OmnigentError
from omnigent.server.agent_mentions import validate_agent_mention
from omnigent.server.bundles import validate_agent_bundle
from tests._helpers.session import bundle_files


@pytest.mark.parametrize(
    "team_config",
    [
        "name: delivery-team\n",
        "params: {squad: {leader_id: source}}\n",
        "instructions: '### Role 1: Leader'\n",
    ],
)
def test_rejects_team_invitations(team_config: str) -> None:
    base = "spec_version: 1\nname: reviewer\nexecutor:\n  config: {harness: codex}\n"
    if team_config.startswith("name:"):
        base = base.replace("name: reviewer\n", team_config)
    else:
        base += team_config
    spec = validate_agent_bundle(
        bundle_files({"config.yaml": base.encode()}), enforce_handler_allowlist=True
    )
    with pytest.raises(OmnigentError, match="individual agent"):
        validate_agent_mention(spec, parent_session_id="parent", sub_agent_name=None)


@pytest.mark.parametrize("parent,named", [(None, None), ("parent", "embedded")])
def test_invitations_require_a_registered_child(parent: str | None, named: str | None) -> None:
    spec = validate_agent_bundle(
        bundle_files(
            {
                "config.yaml": (
                    b"spec_version: 1\nname: reviewer\nexecutor: {config: {harness: codex}}\n"
                )
            }
        ),
        enforce_handler_allowlist=True,
    )
    with pytest.raises(OmnigentError, match="parent chat"):
        validate_agent_mention(spec, parent_session_id=parent, sub_agent_name=named)


def test_accepts_an_individual_agent() -> None:
    spec = validate_agent_bundle(
        bundle_files(
            {
                "config.yaml": (
                    b"spec_version: 1\nname: reviewer\nexecutor: {config: {harness: codex}}\n"
                )
            }
        ),
        enforce_handler_allowlist=True,
    )
    validate_agent_mention(spec, parent_session_id="parent", sub_agent_name=None)


def test_parent_prompt_coordinates_already_dispatched_agent_assistance() -> None:
    from omnigent.runtime.prompt import AGENT_MENTION_COORDINATION_INSTRUCTION, build_instructions
    from omnigent.spec import AgentSpec

    instructions = build_instructions(
        AgentSpec(spec_version=1, name="coordinator", instructions="Help the user"), None, []
    )
    assert instructions.index("Help the user") < instructions.index(
        AGENT_MENTION_COORDINATION_INSTRUCTION
    )
    assert "Do not independently answer their assigned question" in instructions
    assert "collect its result with sys_read_inbox once" in instructions
    assert "Do not poll sys_read_inbox" in instructions
    assert "End the current turn" in instructions
