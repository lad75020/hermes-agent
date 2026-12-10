"""A2A conversation persistence-file contract (split from test_a2a_plugin for its size cap)."""

from __future__ import annotations

from plugins.platforms.a2a import protocol


def test_load_conversation_skips_non_dict_lines(monkeypatch, tmp_path):
    """A scalar line in a conversation file must not break replay or pollute
    the list[dict] contract."""
    monkeypatch.setenv("HERMES_HOME", str(tmp_path))
    protocol.persist_message("ctx-mixed", "user", "hello", "t1")
    path = protocol._conv_path("ctx-mixed")
    with open(path, "a", encoding="utf-8") as f:
        f.write("42\n")
    convo = protocol.load_conversation("ctx-mixed")
    assert len(convo) == 1 and convo[0]["text"] == "hello"
