"""Adopt-cron-session provenance contract (split from test_sessions_contract for its size cap)."""

from __future__ import annotations

from persistence import SessionId
from tests.contracts.conversation.test_sessions_contract import _new


def test_adopt_cron_session_keeps_provenance_and_first_reply_surface(backend, scope_a, scope_b):
    store_a, store_b = backend.open(scope_a), backend.open(scope_b)
    session_id = SessionId("cron-adopt")
    for store in (store_a, store_b):
        store.sessions.create(_new(session_id, source="cron"))
    assert store_a.sessions.adopt_cron_session(session_id, source="cron") is False
    assert store_a.sessions.adopt_cron_session(session_id, source="") is False
    assert store_a.sessions.adopt_cron_session(SessionId("missing"), source="api_server") is False
    assert store_a.sessions.adopt_cron_session(session_id, source="api_server") is True
    assert store_a.sessions.adopt_cron_session(session_id, source="telegram") is False
    row_a, row_b = store_a.sessions.get(session_id), store_b.sessions.get(session_id)
    assert (row_a.source, row_a.created_source) == ("api_server", "cron")
    assert (row_b.source, row_b.created_source) == ("cron", "cron")
