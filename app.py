from __future__ import annotations

import os
from typing import Any

from flask import Flask, jsonify, render_template, request
from flask_cors import CORS
import language_tool_python
from language_tool_python.exceptions import LanguageToolError, RateLimitError


app = Flask(__name__, static_folder="static", template_folder="templates")
CORS(app)

_lang = os.environ.get("LANGUAGE", "en-US")
_mode = os.environ.get("LT_MODE", "auto").lower()  # auto | public | local

_tool: language_tool_python.LanguageTool | language_tool_python.LanguageToolPublicAPI | None = None
_tool_mode: str | None = None


def _create_tool():
    if _mode == "local":
        return language_tool_python.LanguageTool(_lang)
    if _mode == "public":
        return language_tool_python.LanguageToolPublicAPI(_lang)

    # auto: try public first, then fall back to local
    try:
        return language_tool_python.LanguageToolPublicAPI(_lang)
    except (RateLimitError, LanguageToolError):
        return language_tool_python.LanguageTool(_lang)


def _get_tool():
    global _tool, _tool_mode
    if _tool is not None:
        return _tool

    if _mode in {"local", "public"}:
        _tool = _create_tool()
        _tool_mode = _mode
        return _tool

    # auto: attempt public first; if it errors (including rate limit), fall back to local.
    try:
        _tool = language_tool_python.LanguageToolPublicAPI(_lang)
        _tool_mode = "public"
        return _tool
    except (RateLimitError, LanguageToolError):
        _tool = language_tool_python.LanguageTool(_lang)
        _tool_mode = "local"
        return _tool


@app.get("/")
def home():
    return render_template("index.html")


@app.post("/check")
def check():
    payload: dict[str, Any] | None = request.get_json(silent=True)
    if not payload or "text" not in payload:
        return jsonify({"error": 'Missing required JSON field "text".'}), 400

    text = str(payload["text"])
    tool = _get_tool()
    matches = tool.check(text)
    corrected = language_tool_python.utils.correct(text, matches)

    issues = []
    for m in matches:
        issues.append(
            {
                "offset": m.offset,
                "length": m.errorLength,
                "message": m.message,
                "ruleId": getattr(m.rule, "id", None),
                "replacements": [r.value for r in (m.replacements or [])][:7],
            }
        )

    return jsonify(
        {
            "original": text,
            "corrected": corrected,
            "errors": len(matches),
            "matches": issues,
            "mode": _tool_mode or _mode,
        }
    )


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5050"))
    app.run(host="127.0.0.1", port=port, debug=True)
