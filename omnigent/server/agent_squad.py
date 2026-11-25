"""Compose squads from complete registered agent bundles."""

from __future__ import annotations

import hashlib
import re
import shutil
import tempfile
from pathlib import Path

import yaml

from omnigent.server.bundles import validate_agent_bundle
from omnigent.server.routes.session_mcp_servers import _tar_gz_dir, restore_bundle_executable_bits
from omnigent.server.schemas import AgentSquadRequest
from omnigent.spec import AgentSpec, extract_safe
from omnigent.spec.parser import _ConfigYamlLoader


def _role_instructions(index: int, spec: AgentSpec, *, leader: bool = False) -> str:
    name = spec.params.get("display_name") or spec.name
    label = f"{name} (Leader)" if leader else str(name)
    lines = [
        f"### Role {index}: {label}",
        f"- **Specialization / Focus**: {spec.description or 'Squad specialist'}",
        f"- **Assigned Harness Engine**: {spec.executor.harness_kind}",
    ]
    if spec.executor.model:
        lines.append(f"- **Preferred Model**: {spec.executor.model}")
    if host_id := spec.executor.config.get("host_id"):
        lines.append(f"- **Runner Host**: {host_id}")
    return "\n".join(lines)


def compose_squad_bundle(
    leader: bytes,
    members: dict[str, bytes],
    request: AgentSquadRequest,
    existing: bytes | None = None,
) -> bytes:
    """Keep leader resources and copy member resources under distinct agent roots."""
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory) / "squad"
        original = existing or leader
        extract_safe(original, root)
        config_path = root / "config.yaml"
        config = yaml.load(config_path.read_text(), Loader=_ConfigYamlLoader)
        params = dict(config.get("params") or {})
        previous = params.get("squad") or {}
        # A changed leader supplies the new coordinator's complete environment.
        if existing and previous.get("leader_id") != request.leader_id:
            shutil.rmtree(root)
            extract_safe(leader, root)
            config = yaml.load(config_path.read_text(), Loader=_ConfigYamlLoader)
            params = dict(config.get("params") or {})
            previous = {}
            original = leader
        tools = dict(config.get("tools") or {})
        agent_tools = list(tools.get("agents") or [])
        for name in previous.get("member_names", []):
            if name.startswith("squad_member_") and "/" not in name and "\\" not in name:
                shutil.rmtree(root / "agents" / name, ignore_errors=True)
                agent_tools = [item for item in agent_tools if item != name]
        member_names: list[str] = []
        role_lines = []
        leader_spec = validate_agent_bundle(leader, enforce_handler_allowlist=True)
        role_lines.append(_role_instructions(1, leader_spec, leader=True))
        for index, (agent_id, bundle) in enumerate(members.items(), start=2):
            name = "squad_member_" + hashlib.sha256(agent_id.encode()).hexdigest()[:20]
            child = root / "agents" / name
            if child.exists():
                raise ValueError("A bundle asset occupies the squad member path")
            extract_safe(bundle, child)
            restore_bundle_executable_bits(child, bundle)
            child_path = child / "config.yaml"
            child_config = yaml.load(child_path.read_text(), Loader=_ConfigYamlLoader)
            member_spec = validate_agent_bundle(bundle, enforce_handler_allowlist=True)
            child_config["name"] = name
            child_path.write_text(yaml.safe_dump(child_config, sort_keys=False))
            member_names.append(name)
            agent_tools.append(name)
            role_lines.append(
                _role_instructions(index, member_spec) + f"\n- **Agent tool**: {name}"
            )
        tools["agents"] = agent_tools
        config["tools"] = tools
        config["name"] = request.name
        config["description"] = request.description
        params["display_name"] = request.display_name.strip()
        if request.avatar:
            params["avatar"] = request.avatar
        else:
            params.pop("avatar", None)
        params["squad"] = {
            "leader_id": request.leader_id,
            "member_ids": list(members),
            "member_names": member_names,
        }
        config["params"] = params
        instructions = (
            validate_agent_bundle(original, enforce_handler_allowlist=True).instructions or ""
        )
        instructions = re.sub(
            r"\n\n<!-- squad-assignments:start -->.*?<!-- squad-assignments:end -->",
            "",
            instructions,
            flags=re.DOTALL,
        )
        instructions += (
            "\n\n<!-- squad-assignments:start -->\n## Team Members & Responsibilities:\n\n"
            + "\n\n".join(role_lines)
        )
        instructions += (
            "\n\nCoordinate the squad and delegate to the named agent tools when appropriate."
            "\n<!-- squad-assignments:end -->"
        )
        path = "squad-instructions-" + hashlib.sha256(instructions.encode()).hexdigest() + ".md"
        (root / path).write_text(instructions)
        config["instructions"] = path
        config_path.write_text(yaml.safe_dump(config, sort_keys=False))
        result = _tar_gz_dir(root, original_bundle=original)
        validate_agent_bundle(result, enforce_handler_allowlist=True)
        return result
