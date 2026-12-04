"""Organization and Host Assignment management store."""

from __future__ import annotations

import contextlib
import json
import logging
import os
import secrets
from typing import Any

from sqlalchemy import BigInteger, ForeignKey, Integer, String, Text, delete, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Mapped, Session, mapped_column

from omnigent.db.db_models import OmnigentBase, SqlUser, Uuid16, current_workspace_id
from omnigent.db.utils import get_or_create_engine, make_named_managed_session_maker, now_epoch
from omnigent.models.model_fallbacks import NATIVE_ANTIGRAVITY_MODELS

_logger = logging.getLogger(__name__)


class SqlHostPermission(OmnigentBase):
    """Junction table mapping (workspace_id, host_id, user_id) to host permissions."""

    __tablename__ = "host_permissions"

    workspace_id: Mapped[int] = mapped_column(
        BigInteger,
        primary_key=True,
        default=current_workspace_id,
    )
    host_id: Mapped[str] = mapped_column(Uuid16(), primary_key=True)
    user_id: Mapped[str] = mapped_column(String(128), primary_key=True)
    level: Mapped[int] = mapped_column(Integer, default=1)
    assigned_by: Mapped[str | None] = mapped_column(String(128), nullable=True)
    created_at: Mapped[int] = mapped_column(Integer, default=now_epoch)
    allowed_models: Mapped[str | None] = mapped_column(Text, nullable=True)
    harness: Mapped[str | None] = mapped_column(Text, nullable=True)
    default_model: Mapped[str | None] = mapped_column(String(128), nullable=True)
    allowed_harnesses: Mapped[str | None] = mapped_column(Text, nullable=True)


class SqlOrganization(OmnigentBase):
    """Organization / team definition."""

    __tablename__ = "organizations"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_by: Mapped[str] = mapped_column(String(128), nullable=False)
    created_at: Mapped[int] = mapped_column(Integer, default=now_epoch)


class SqlOrganizationMember(OmnigentBase):
    """Members of an organization."""

    __tablename__ = "organization_members"

    organization_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("organizations.id", ondelete="CASCADE"),
        primary_key=True,
    )
    user_id: Mapped[str] = mapped_column(String(128), primary_key=True)
    role: Mapped[str] = mapped_column(String(32), default="member")
    created_at: Mapped[int] = mapped_column(Integer, default=now_epoch)


class SqlOrganizationHostAssignment(OmnigentBase):
    """Host assignments to organizations."""

    __tablename__ = "organization_host_assignments"

    organization_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("organizations.id", ondelete="CASCADE"),
        primary_key=True,
    )
    workspace_id: Mapped[int] = mapped_column(
        BigInteger,
        primary_key=True,
        default=current_workspace_id,
    )
    host_id: Mapped[str] = mapped_column(Uuid16(), primary_key=True)
    created_at: Mapped[int] = mapped_column(Integer, default=now_epoch)
    allowed_models: Mapped[str | None] = mapped_column(Text, nullable=True)
    harness: Mapped[str | None] = mapped_column(Text, nullable=True)
    default_model: Mapped[str | None] = mapped_column(String(128), nullable=True)
    allowed_harnesses: Mapped[str | None] = mapped_column(Text, nullable=True)


class SqlOrganizationInvite(OmnigentBase):
    """Pending invite metadata binding a token to an organization and role."""

    __tablename__ = "organization_invites"

    token_id: Mapped[str] = mapped_column(String(128), primary_key=True)
    organization_id: Mapped[str] = mapped_column(String(64), nullable=False)
    role: Mapped[str] = mapped_column(String(32), default="member")
    created_by: Mapped[str] = mapped_column(String(128), nullable=False)
    created_at: Mapped[int] = mapped_column(Integer, default=now_epoch)


class SqlAgentDivisionAccess(OmnigentBase):
    """Publication policy; an empty division list retains explicit revocation."""

    __tablename__ = "agent_division_access"

    workspace_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True, default=current_workspace_id
    )
    agent_id: Mapped[str] = mapped_column(String(128), primary_key=True)
    division_ids: Mapped[str] = mapped_column(Text, nullable=False)
    assigned_by: Mapped[str] = mapped_column(String(128), nullable=False)


class SqlAgentUserAccess(OmnigentBase):
    """Explicit account use grants remain separate from agent ownership."""

    __tablename__ = "agent_user_access"
    workspace_id: Mapped[int] = mapped_column(
        BigInteger, primary_key=True, default=current_workspace_id
    )
    agent_id: Mapped[str] = mapped_column(String(128), primary_key=True)
    user_ids: Mapped[str] = mapped_column(Text, nullable=False)
    assigned_by: Mapped[str] = mapped_column(String(128), nullable=False)


class OrganizationStore:
    """Store for managing organizations and host permissions."""

    def __init__(self, db_uri: str | None = None) -> None:
        import tempfile

        uri = (
            db_uri
            or os.environ.get("DATABASE_URL")
            or os.environ.get("OMNIGENT_STORAGE_LOCATION")
            or f"sqlite:///{tempfile.gettempdir()}/omnigent_default.db"
        )
        self.storage_location = uri
        self._engine = get_or_create_engine(uri)
        self._agent_session = make_named_managed_session_maker(
            self._engine, query_name_prefix="omnigent.agent_division_access"
        )
        try:
            OmnigentBase.metadata.create_all(
                self._engine,
                tables=[
                    OmnigentBase.metadata.tables[model.__tablename__]
                    for model in (
                        SqlHostPermission,
                        SqlOrganization,
                        SqlOrganizationMember,
                        SqlOrganizationHostAssignment,
                        SqlOrganizationInvite,
                        SqlAgentDivisionAccess,
                        SqlAgentUserAccess,
                    )
                ],
                checkfirst=True,
            )
        except SQLAlchemyError as e:
            _logger.warning("Could not auto-create organization tables: %s", e)

    def _session(self) -> Session:
        return Session(self._engine)

    def get_agent_divisions(self, agent_id: str) -> list[str] | None:
        with self._agent_session("read_publication") as session:
            row = session.get(SqlAgentDivisionAccess, (current_workspace_id(), agent_id))
            return json.loads(row.division_ids) if row else None

    def set_agent_divisions(
        self, agent_id: str, division_ids: list[str], assigned_by: str
    ) -> list[str]:
        ids = sorted(set(division_ids))
        with self._agent_session("publish_to_divisions") as session:
            found = set(
                session.scalars(select(SqlOrganization.id).where(SqlOrganization.id.in_(ids)))
            )
            if found != set(ids):
                raise ValueError("Division not found")
            row = session.get(SqlAgentDivisionAccess, (current_workspace_id(), agent_id))
            if row is None:
                session.add(
                    SqlAgentDivisionAccess(
                        agent_id=agent_id, division_ids=json.dumps(ids), assigned_by=assigned_by
                    )
                )
            else:
                row.division_ids = json.dumps(ids)
                row.assigned_by = assigned_by
        return ids

    def get_agent_users(self, agent_id: str) -> list[str] | None:
        with self._agent_session("read_account_publication") as session:
            row = session.get(SqlAgentUserAccess, (current_workspace_id(), agent_id))
            return json.loads(row.user_ids) if row else None

    def set_agent_users(self, agent_id: str, user_ids: list[str], assigned_by: str) -> list[str]:
        ids = sorted(set(user_ids))
        with self._agent_session("publish_to_accounts") as session:
            found = set(
                session.scalars(
                    select(SqlUser.id).where(
                        SqlUser.workspace_id == current_workspace_id(),
                        SqlUser.deleted_at.is_(None),
                        SqlUser.id.in_(ids),
                    )
                )
            )
            if found != set(ids):
                raise ValueError("User not found")
            row = session.get(SqlAgentUserAccess, (current_workspace_id(), agent_id))
            if row is None:
                session.add(
                    SqlAgentUserAccess(
                        agent_id=agent_id, user_ids=json.dumps(ids), assigned_by=assigned_by
                    )
                )
            else:
                row.user_ids = json.dumps(ids)
                row.assigned_by = assigned_by
        return ids

    def agent_division_access(self, agent_id: str, user_id: str | None) -> tuple[bool, bool]:
        with self._agent_session("authorize_use") as session:
            row = session.get(SqlAgentDivisionAccess, (current_workspace_id(), agent_id))
            direct = session.get(SqlAgentUserAccess, (current_workspace_id(), agent_id))
            if row is None and direct is None:
                return False, False
            if user_id and direct and user_id in json.loads(direct.user_ids):
                user = session.get(SqlUser, (current_workspace_id(), user_id))
                if user is not None and user.deleted_at is None:
                    return True, True
            divisions = json.loads(row.division_ids) if row else []
            allowed = bool(
                user_id
                and session.scalar(
                    select(SqlOrganizationMember.user_id)
                    .join(
                        SqlOrganization,
                        SqlOrganization.id == SqlOrganizationMember.organization_id,
                    )
                    .where(
                        SqlOrganizationMember.user_id == user_id,
                        SqlOrganizationMember.organization_id.in_(divisions),
                    )
                    .limit(1)
                )
            )
            return True, allowed

    def get_agents_assigned_to_division(self, division_id: str) -> list[str]:
        with self._agent_session("discover_division_resources") as session:
            policies = session.scalars(
                select(SqlAgentDivisionAccess).where(
                    SqlAgentDivisionAccess.workspace_id == current_workspace_id()
                )
            )
            return sorted(
                row.agent_id for row in policies if division_id in json.loads(row.division_ids)
            )

    def get_division_agent_ids(self, user_id: str) -> list[str]:
        with self._agent_session("discover_assigned_agents") as session:
            divisions = set(
                session.scalars(
                    select(SqlOrganizationMember.organization_id)
                    .join(
                        SqlOrganization,
                        SqlOrganization.id == SqlOrganizationMember.organization_id,
                    )
                    .where(SqlOrganizationMember.user_id == user_id)
                )
            )
            policies = session.scalars(
                select(SqlAgentDivisionAccess).where(
                    SqlAgentDivisionAccess.workspace_id == current_workspace_id()
                )
            )
            assigned = {
                row.agent_id
                for row in policies
                if divisions.intersection(json.loads(row.division_ids))
            }
            direct = session.scalars(
                select(SqlAgentUserAccess).where(
                    SqlAgentUserAccess.workspace_id == current_workspace_id()
                )
            )
            user = session.get(SqlUser, (current_workspace_id(), user_id))
            if user is not None and user.deleted_at is None:
                assigned.update(
                    row.agent_id for row in direct if user_id in json.loads(row.user_ids)
                )
            return sorted(assigned)

    def remove_agent_divisions(self, agent_id: str) -> None:
        with self._agent_session("remove_publication") as session:
            session.execute(
                delete(SqlAgentDivisionAccess).where(
                    SqlAgentDivisionAccess.workspace_id == current_workspace_id(),
                    SqlAgentDivisionAccess.agent_id == agent_id,
                )
            )

            session.execute(
                delete(SqlAgentUserAccess).where(
                    SqlAgentUserAccess.workspace_id == current_workspace_id(),
                    SqlAgentUserAccess.agent_id == agent_id,
                )
            )

    # ── Host Assignments ──────────────────────────────────────────

    def assign_user_to_host(
        self,
        host_id: str,
        user_id: str,
        assigned_by: str | None = None,
        level: int = 1,
        allowed_models: list[str] | None = None,
    ) -> dict[str, Any]:
        ws_id = current_workspace_id()
        models_str = json.dumps(allowed_models) if allowed_models is not None else None
        with self._session() as s:
            row = s.get(SqlHostPermission, (ws_id, host_id, user_id))
            if row is None:
                row = SqlHostPermission(
                    workspace_id=ws_id,
                    host_id=host_id,
                    user_id=user_id,
                    level=level,
                    assigned_by=assigned_by,
                    created_at=now_epoch(),
                    allowed_models=models_str,
                )
                s.add(row)
            else:
                row.level = level
                row.assigned_by = assigned_by
                row.allowed_models = models_str
            s.commit()
            return {
                "host_id": host_id,
                "user_id": user_id,
                "level": row.level,
                "assigned_by": row.assigned_by,
                "created_at": row.created_at,
                "allowed_models": allowed_models,
            }

    def unassign_user_from_host(self, host_id: str, user_id: str) -> bool:
        ws_id = current_workspace_id()
        with self._session() as s:
            row = s.get(SqlHostPermission, (ws_id, host_id, user_id))
            if row is not None:
                s.delete(row)
                s.commit()
                return True
            return False

    def assign_org_to_host(
        self,
        host_id: str,
        organization_id: str,
        allowed_models: list[str] | None = None,
    ) -> dict[str, Any]:
        ws_id = current_workspace_id()
        models_str = json.dumps(allowed_models) if allowed_models is not None else None
        with self._session() as s:
            row = s.get(SqlOrganizationHostAssignment, (organization_id, ws_id, host_id))
            if row is None:
                row = SqlOrganizationHostAssignment(
                    organization_id=organization_id,
                    workspace_id=ws_id,
                    host_id=host_id,
                    created_at=now_epoch(),
                    allowed_models=models_str,
                )
                s.add(row)
            else:
                row.allowed_models = models_str
            s.commit()
            return {
                "organization_id": organization_id,
                "host_id": host_id,
                "created_at": row.created_at,
                "allowed_models": allowed_models,
            }

    def unassign_org_from_host(self, host_id: str, organization_id: str) -> bool:
        ws_id = current_workspace_id()
        with self._session() as s:
            row = s.get(SqlOrganizationHostAssignment, (organization_id, ws_id, host_id))
            if row is not None:
                s.delete(row)
                s.commit()
                return True
            return False

    def list_host_assignments(self, host_id: str) -> dict[str, Any]:
        ws_id = current_workspace_id()
        with self._session() as s:
            user_rows = (
                s.execute(
                    select(SqlHostPermission).where(
                        SqlHostPermission.workspace_id == ws_id,
                        SqlHostPermission.host_id == host_id,
                    )
                )
                .scalars()
                .all()
            )
            org_rows = s.execute(
                select(SqlOrganizationHostAssignment, SqlOrganization.name)
                .join(
                    SqlOrganization,
                    SqlOrganization.id == SqlOrganizationHostAssignment.organization_id,
                )
                .where(
                    SqlOrganizationHostAssignment.workspace_id == ws_id,
                    SqlOrganizationHostAssignment.host_id == host_id,
                )
            ).all()

            users = []
            for r in user_rows:
                models = None
                if r.allowed_models:
                    with contextlib.suppress(json.JSONDecodeError):
                        models = json.loads(r.allowed_models)
                users.append(
                    {
                        "user_id": r.user_id,
                        "level": r.level,
                        "assigned_by": r.assigned_by,
                        "created_at": r.created_at,
                        "allowed_models": models,
                    }
                )

            orgs = []
            for r in org_rows:
                models = None
                if r[0].allowed_models:
                    with contextlib.suppress(json.JSONDecodeError):
                        models = json.loads(r[0].allowed_models)
                orgs.append(
                    {
                        "organization_id": r[0].organization_id,
                        "name": r[1],
                        "created_at": r[0].created_at,
                        "allowed_models": models,
                    }
                )

            return {"users": users, "organizations": orgs}

    def get_user_authorized_host_ids(self, user_id: str) -> set[str]:
        ws_id = current_workspace_id()
        with self._session() as s:
            direct_hosts = (
                s.execute(
                    select(SqlHostPermission.host_id).where(
                        SqlHostPermission.workspace_id == ws_id,
                        SqlHostPermission.user_id == user_id,
                    )
                )
                .scalars()
                .all()
            )

            org_hosts = (
                s.execute(
                    select(SqlOrganizationHostAssignment.host_id)
                    .join(
                        SqlOrganizationMember,
                        SqlOrganizationMember.organization_id
                        == SqlOrganizationHostAssignment.organization_id,
                    )
                    .where(
                        SqlOrganizationHostAssignment.workspace_id == ws_id,
                        SqlOrganizationMember.user_id == user_id,
                    )
                )
                .scalars()
                .all()
            )

            return set(direct_hosts) | set(org_hosts)

    def is_user_authorized_for_host(
        self,
        user_id: str | None,
        host_id: str,
        host_owner: str | None = None,
        is_admin: bool = False,
    ) -> bool:
        if not user_id:
            return True
        if is_admin or user_id == host_owner:
            return True
        if os.environ.get("OMNIGENT_SHARED_HOST", "").lower() in ("1", "true", "yes", "on"):
            return True
        authorized = self.get_user_authorized_host_ids(user_id)
        return host_id in authorized

    def get_user_allowed_models(self, user_id: str, host_id: str) -> list[str] | None:
        """Return allowed model list for a user on host_id, or None if all models allowed."""
        ws_id = current_workspace_id()
        with self._session() as s:
            # 1. Check direct user permission
            user_perm = s.get(SqlHostPermission, (ws_id, host_id, user_id))
            if user_perm is not None and user_perm.allowed_models is not None:
                try:
                    return json.loads(user_perm.allowed_models)
                except json.JSONDecodeError:
                    return None

            # An explicit unrestricted assignment grants access to all models.
            if user_perm is not None and user_perm.allowed_models is None:
                return None

            # 2. Check team/organization permissions
            user_orgs = (
                s.execute(
                    select(SqlOrganizationMember.organization_id).where(
                        SqlOrganizationMember.user_id == user_id
                    )
                )
                .scalars()
                .all()
            )

            if not user_orgs:
                return None

            org_assignments = (
                s.execute(
                    select(SqlOrganizationHostAssignment).where(
                        SqlOrganizationHostAssignment.workspace_id == ws_id,
                        SqlOrganizationHostAssignment.host_id == host_id,
                        SqlOrganizationHostAssignment.organization_id.in_(user_orgs),
                    )
                )
                .scalars()
                .all()
            )

            if not org_assignments:
                return None

            allowed_union: set[str] = set()
            has_restriction = False
            for oa in org_assignments:
                if oa.allowed_models is None:
                    # One team has full model access
                    return None
                try:
                    models = json.loads(oa.allowed_models)
                    if isinstance(models, list):
                        allowed_union.update(models)
                        has_restriction = True
                except json.JSONDecodeError:
                    pass

            return list(allowed_union) if has_restriction else None

    def get_all_user_host_assignments(self) -> dict[str, dict[str, Any]]:
        """Return each user's assigned Runner, harness, models, and permission level."""
        ws_id = current_workspace_id()
        with self._session() as s:
            rows = (
                s.execute(select(SqlHostPermission).where(SqlHostPermission.workspace_id == ws_id))
                .scalars()
                .all()
            )
            mapping: dict[str, dict[str, Any]] = {}
            for r in rows:
                models = None
                if r.allowed_models:
                    with contextlib.suppress(json.JSONDecodeError):
                        models = json.loads(r.allowed_models)
                allowed_harnesses = None
                if r.allowed_harnesses:
                    with contextlib.suppress(json.JSONDecodeError):
                        allowed_harnesses = json.loads(r.allowed_harnesses)
                harness = r.harness
                if not harness and models:
                    if any("gemini" in m.lower() for m in models):
                        harness = "antigravity-native"
                    elif any("gpt" in m.lower() for m in models):
                        harness = "codex-native"
                if not allowed_harnesses and harness:
                    allowed_harnesses = [harness]
                mapping[r.user_id] = {
                    "host_id": r.host_id,
                    "level": r.level,
                    "harness": harness or "antigravity-native",
                    "default_model": r.default_model
                    or (models[0] if models else NATIVE_ANTIGRAVITY_MODELS.model_ids[3]),
                    "allowed_harnesses": allowed_harnesses or [harness or "antigravity-native"],
                    "allowed_models": models,
                }
            return mapping

    def get_user_execution_assignment(self, user_id: str) -> dict[str, Any] | None:
        """Return the execution assignment for a specific user."""
        ws_id = current_workspace_id()
        with self._session() as s:
            row = (
                s.execute(
                    select(SqlHostPermission).where(
                        SqlHostPermission.workspace_id == ws_id,
                        SqlHostPermission.user_id == user_id,
                    )
                )
                .scalars()
                .first()
            )
            if row is None:
                return None
            models = None
            if row.allowed_models:
                with contextlib.suppress(json.JSONDecodeError):
                    models = json.loads(row.allowed_models)
            allowed_harnesses = None
            if row.allowed_harnesses:
                with contextlib.suppress(json.JSONDecodeError):
                    allowed_harnesses = json.loads(row.allowed_harnesses)
            harness = row.harness
            if not harness and models:
                if any("gemini" in m.lower() for m in models):
                    harness = "antigravity-native"
                elif any("gpt" in m.lower() for m in models):
                    harness = "codex-native"
            if not allowed_harnesses and harness:
                allowed_harnesses = [harness]
            return {
                "user_id": row.user_id,
                "host_id": row.host_id,
                "level": row.level,
                "harness": harness
                or (allowed_harnesses[0] if allowed_harnesses else "antigravity-native"),
                "default_model": row.default_model
                or (models[0] if models else NATIVE_ANTIGRAVITY_MODELS.model_ids[3]),
                "allowed_harnesses": allowed_harnesses or [harness or "antigravity-native"],
                "allowed_models": models,
            }

    def set_user_host_execution(
        self,
        user_id: str,
        host_id: str | None,
        allowed_models: list[str] | None = None,
        assigned_by: str | None = None,
        level: int = 1,
        harness: str | None = None,
        default_model: str | None = None,
        allowed_harnesses: list[str] | None = None,
    ) -> dict[str, Any]:
        """Update host assignment, harness, default model, and allowed models for a user."""
        ws_id = current_workspace_id()
        with self._session() as s:
            if host_id is None:
                s.execute(
                    delete(SqlHostPermission).where(
                        SqlHostPermission.workspace_id == ws_id,
                        SqlHostPermission.user_id == user_id,
                    )
                )
                s.commit()
                return {
                    "user_id": user_id,
                    "host_id": None,
                    "allowed_models": None,
                    "harness": None,
                    "default_model": None,
                    "allowed_harnesses": None,
                }

            # If harness not provided, infer from allowed_harnesses or allowed_models
            if not harness and allowed_harnesses:
                harness = allowed_harnesses[0]
            elif not harness and allowed_models:
                if any("gemini" in m.lower() for m in allowed_models):
                    harness = "antigravity-native"
                elif any("gpt" in m.lower() for m in allowed_models):
                    harness = "codex-native"

            if not allowed_harnesses and harness:
                allowed_harnesses = [harness]

            models_str = json.dumps(allowed_models) if allowed_models is not None else None
            harnesses_str = (
                json.dumps(allowed_harnesses) if allowed_harnesses is not None else None
            )

            # remove other host assignments for this user
            s.execute(
                delete(SqlHostPermission).where(
                    SqlHostPermission.workspace_id == ws_id,
                    SqlHostPermission.user_id == user_id,
                    SqlHostPermission.host_id != host_id,
                )
            )
            row = s.get(SqlHostPermission, (ws_id, host_id, user_id))
            if row is None:
                row = SqlHostPermission(
                    workspace_id=ws_id,
                    host_id=host_id,
                    user_id=user_id,
                    level=level,
                    assigned_by=assigned_by,
                    created_at=now_epoch(),
                    allowed_models=models_str,
                    harness=harness,
                    default_model=default_model,
                    allowed_harnesses=harnesses_str,
                )
                s.add(row)
            else:
                row.level = level
                row.assigned_by = assigned_by
                row.allowed_models = models_str
                if harness is not None:
                    row.harness = harness
                if default_model is not None:
                    row.default_model = default_model
                if harnesses_str is not None:
                    row.allowed_harnesses = harnesses_str
            s.commit()
            return {
                "user_id": user_id,
                "host_id": host_id,
                "level": level,
                "harness": row.harness,
                "default_model": row.default_model,
                "allowed_harnesses": allowed_harnesses,
                "allowed_models": allowed_models,
            }

    # ── Organizations ──────────────────────────────────────────────

    def create_organization(
        self,
        name: str,
        created_by: str,
        description: str | None = None,
        org_id: str | None = None,
    ) -> dict[str, Any]:
        oid = org_id or f"org_{secrets.token_hex(8)}"
        with self._session() as s:
            org = SqlOrganization(
                id=oid,
                name=name,
                description=description,
                created_by=created_by,
                created_at=now_epoch(),
            )
            s.add(org)
            admin_mem = SqlOrganizationMember(
                organization_id=oid,
                user_id=created_by,
                role="admin",
                created_at=now_epoch(),
            )
            s.add(admin_mem)
            s.commit()
            return {
                "id": org.id,
                "name": org.name,
                "description": org.description,
                "created_by": org.created_by,
                "created_at": org.created_at,
            }

    def list_organizations(
        self, user_id: str | None = None, is_admin: bool = False
    ) -> list[dict[str, Any]]:
        with self._session() as s:
            if is_admin or user_id is None:
                orgs = (
                    s.execute(select(SqlOrganization).order_by(SqlOrganization.created_at.desc()))
                    .scalars()
                    .all()
                )
            else:
                orgs = (
                    s.execute(
                        select(SqlOrganization)
                        .join(
                            SqlOrganizationMember,
                            SqlOrganizationMember.organization_id == SqlOrganization.id,
                        )
                        .where(SqlOrganizationMember.user_id == user_id)
                        .order_by(SqlOrganization.created_at.desc())
                    )
                    .scalars()
                    .all()
                )

            result = []
            for org in orgs:
                members = (
                    s.execute(
                        select(SqlOrganizationMember).where(
                            SqlOrganizationMember.organization_id == org.id
                        )
                    )
                    .scalars()
                    .all()
                )
                host_rows = (
                    s.execute(
                        select(SqlOrganizationHostAssignment).where(
                            SqlOrganizationHostAssignment.organization_id == org.id
                        )
                    )
                    .scalars()
                    .all()
                )
                assigned_hosts = [h.host_id for h in host_rows]
                host_details = []
                for h in host_rows:
                    models = None
                    if h.allowed_models:
                        with contextlib.suppress(json.JSONDecodeError):
                            models = json.loads(h.allowed_models)
                    host_details.append(
                        {
                            "host_id": h.host_id,
                            "allowed_models": models,
                        }
                    )
                supervisors = [m.user_id for m in members if m.role == "supervisor"]
                result.append(
                    {
                        "id": org.id,
                        "name": org.name,
                        "description": org.description,
                        "created_by": org.created_by,
                        "created_at": org.created_at,
                        "member_count": len(members),
                        "supervisors": supervisors,
                        "assigned_hosts": assigned_hosts,
                        "assigned_host_details": host_details,
                    }
                )
            return result

    def get_organization(self, org_id: str) -> dict[str, Any] | None:
        with self._session() as s:
            org = s.get(SqlOrganization, org_id)
            if org is None:
                return None
            members = (
                s.execute(
                    select(SqlOrganizationMember).where(
                        SqlOrganizationMember.organization_id == org_id
                    )
                )
                .scalars()
                .all()
            )
            host_rows = (
                s.execute(
                    select(SqlOrganizationHostAssignment).where(
                        SqlOrganizationHostAssignment.organization_id == org_id
                    )
                )
                .scalars()
                .all()
            )
            assigned_hosts = [h.host_id for h in host_rows]
            host_details = []
            for h in host_rows:
                models = None
                if h.allowed_models:
                    with contextlib.suppress(json.JSONDecodeError):
                        models = json.loads(h.allowed_models)
                host_details.append(
                    {
                        "host_id": h.host_id,
                        "allowed_models": models,
                    }
                )
            supervisors = [m.user_id for m in members if m.role == "supervisor"]
            return {
                "id": org.id,
                "name": org.name,
                "description": org.description,
                "created_by": org.created_by,
                "created_at": org.created_at,
                "members": [
                    {"user_id": m.user_id, "role": m.role, "created_at": m.created_at}
                    for m in members
                ],
                "supervisors": supervisors,
                "assigned_hosts": assigned_hosts,
                "assigned_host_details": host_details,
            }

    def delete_organization(self, org_id: str) -> bool:
        with self._session() as s:
            org = s.get(SqlOrganization, org_id)
            if org is not None:
                s.delete(org)
                s.commit()
                return True
            return False

    def add_org_member(self, org_id: str, user_id: str, role: str = "member") -> dict[str, Any]:
        with self._session() as s:
            member = s.get(SqlOrganizationMember, (org_id, user_id))
            if member is None:
                member = SqlOrganizationMember(
                    organization_id=org_id,
                    user_id=user_id,
                    role=role,
                    created_at=now_epoch(),
                )
                s.add(member)
            else:
                member.role = role
            s.commit()
            return {
                "organization_id": org_id,
                "user_id": user_id,
                "role": member.role,
                "created_at": member.created_at,
            }

    def remove_org_member(self, org_id: str, user_id: str) -> bool:
        with self._session() as s:
            member = s.get(SqlOrganizationMember, (org_id, user_id))
            if member is not None:
                s.delete(member)
                s.commit()
                return True
            return False

    # ── Organization Invites & Supervisor Roles ────────────────────

    def create_org_invite(
        self,
        token_id: str,
        organization_id: str,
        role: str = "member",
        created_by: str = "",
    ) -> dict[str, Any]:
        with self._session() as s:
            invite = SqlOrganizationInvite(
                token_id=token_id,
                organization_id=organization_id,
                role=role,
                created_by=created_by,
                created_at=now_epoch(),
            )
            s.add(invite)
            s.commit()
            return {
                "token_id": token_id,
                "organization_id": organization_id,
                "role": role,
                "created_by": created_by,
            }

    def consume_org_invite(self, token_id: str, user_id: str) -> dict[str, Any] | None:
        with self._session() as s:
            invite = s.get(SqlOrganizationInvite, token_id)
            if invite is None:
                return None
            org_id = invite.organization_id
            role = invite.role
            member = s.get(SqlOrganizationMember, (org_id, user_id))
            if member is None:
                member = SqlOrganizationMember(
                    organization_id=org_id,
                    user_id=user_id,
                    role=role,
                    created_at=now_epoch(),
                )
                s.add(member)
            else:
                member.role = role
            s.delete(invite)
            s.commit()
            return {
                "organization_id": org_id,
                "user_id": user_id,
                "role": role,
            }

    def get_user_organizations(self, user_id: str) -> list[dict[str, Any]]:
        with self._session() as s:
            rows = s.execute(
                select(
                    SqlOrganizationMember.organization_id,
                    SqlOrganizationMember.role,
                    SqlOrganization.name,
                )
                .join(SqlOrganization, SqlOrganization.id == SqlOrganizationMember.organization_id)
                .where(SqlOrganizationMember.user_id == user_id)
            ).all()
            return [{"id": r[0], "role": r[1], "name": r[2]} for r in rows]

    def get_all_users_organizations_map(self) -> dict[str, list[dict[str, Any]]]:
        with self._session() as s:
            rows = s.execute(
                select(
                    SqlOrganizationMember.user_id,
                    SqlOrganizationMember.organization_id,
                    SqlOrganizationMember.role,
                    SqlOrganization.name,
                ).join(
                    SqlOrganization, SqlOrganization.id == SqlOrganizationMember.organization_id
                )
            ).all()
            result: dict[str, list[dict[str, Any]]] = {}
            for uid, org_id, role, org_name in rows:
                result.setdefault(uid, []).append(
                    {
                        "id": org_id,
                        "name": org_name,
                        "role": role,
                    }
                )
            return result

    def is_user_supervisor(self, user_id: str, org_id: str | None = None) -> bool:
        with self._session() as s:
            query = select(SqlOrganizationMember).where(
                SqlOrganizationMember.user_id == user_id,
                SqlOrganizationMember.role.in_(("supervisor", "admin", "lead")),
            )
            if org_id:
                query = query.where(SqlOrganizationMember.organization_id == org_id)
            match = s.execute(query).first()
            return match is not None

    def get_supervisor_org_ids(self, user_id: str) -> list[str]:
        with self._session() as s:
            rows = (
                s.execute(
                    select(SqlOrganizationMember.organization_id).where(
                        SqlOrganizationMember.user_id == user_id,
                        SqlOrganizationMember.role.in_(("supervisor", "admin", "lead")),
                    )
                )
                .scalars()
                .all()
            )
            return list(rows)

    def get_supervisor_managed_users(self, supervisor_user_id: str) -> list[str]:
        org_ids = self.get_supervisor_org_ids(supervisor_user_id)
        if not org_ids:
            return []
        with self._session() as s:
            rows = (
                s.execute(
                    select(SqlOrganizationMember.user_id).where(
                        SqlOrganizationMember.organization_id.in_(org_ids)
                    )
                )
                .scalars()
                .all()
            )
            return list(set(rows))

    def get_org_hosts(self, org_id: str) -> list[str]:
        with self._session() as s:
            rows = (
                s.execute(
                    select(SqlOrganizationHostAssignment.host_id).where(
                        SqlOrganizationHostAssignment.organization_id == org_id
                    )
                )
                .scalars()
                .all()
            )
            return [h.hex() if isinstance(h, (bytes, bytearray)) else str(h) for h in rows]

    def get_org_host_details(self, org_id: str, host_id: str) -> dict[str, Any] | None:
        ws_id = current_workspace_id()
        with self._session() as s:
            row = s.get(SqlOrganizationHostAssignment, (org_id, ws_id, host_id))
            if row is None:
                return None
            return {
                "organization_id": org_id,
                "host_id": host_id,
                "allowed_models": json.loads(row.allowed_models) if row.allowed_models else None,
                "allowed_harnesses": json.loads(row.allowed_harnesses)
                if row.allowed_harnesses
                else None,
                "harness": row.harness,
                "default_model": row.default_model,
            }

    def update_member_role(self, org_id: str, user_id: str, role: str) -> dict[str, Any] | None:
        with self._session() as s:
            member = s.get(SqlOrganizationMember, (org_id, user_id))
            if member is None:
                return None
            member.role = role
            s.commit()
            return {
                "organization_id": org_id,
                "user_id": user_id,
                "role": member.role,
            }


_global_org_store: OrganizationStore | None = None


def get_organization_store(db_uri: str | None = None) -> OrganizationStore:
    global _global_org_store
    if db_uri and (_global_org_store is None or _global_org_store.storage_location != db_uri):
        _global_org_store = OrganizationStore(db_uri=db_uri)
    elif _global_org_store is None:
        _global_org_store = OrganizationStore()
    return _global_org_store


def set_organization_store(store: OrganizationStore) -> None:
    global _global_org_store
    _global_org_store = store
