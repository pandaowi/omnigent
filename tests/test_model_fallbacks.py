"""Offline native catalogs preserve their rows independently of callers."""

import pytest

from omnigent.models.model_fallbacks import (
    NATIVE_ANTIGRAVITY_MODELS,
    NATIVE_CLAUDE_MODELS,
    NATIVE_CODEX_MODELS,
    NATIVE_OPENCODE_MODELS,
    StaticModelFallback,
    native_fallback_rows,
)


@pytest.mark.parametrize(
    "catalog",
    [NATIVE_ANTIGRAVITY_MODELS, NATIVE_CLAUDE_MODELS, NATIVE_CODEX_MODELS, NATIVE_OPENCODE_MODELS],
)
def test_native_catalog_rows_are_complete_and_independent(catalog: StaticModelFallback) -> None:
    rows = native_fallback_rows(catalog)
    assert [row["id"] for row in rows] == list(catalog.model_ids)
    assert all(isinstance(row["displayName"], str) and row["displayName"] for row in rows)
    assert sum(row.get("isDefault") is True for row in rows) == 1
    rows[0]["displayName"] = "Changed by caller"
    assert native_fallback_rows(catalog)[0]["displayName"] != "Changed by caller"
