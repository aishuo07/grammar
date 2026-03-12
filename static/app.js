const els = {
  text: document.getElementById("text"),
  checkBtn: document.getElementById("checkBtn"),
  copyBtn: document.getElementById("copyBtn"),
  status: document.getElementById("status"),
  count: document.getElementById("count"),
  highlight: document.getElementById("highlight"),
  suggestions: document.getElementById("suggestions"),
  corrected: document.getElementById("corrected"),
};

let lastResponse = null;

function escapeHtml(s) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function setBusy(busy, msg) {
  els.checkBtn.disabled = busy;
  els.status.textContent = msg || (busy ? "Working..." : "Idle");
}

function renderCount(n) {
  els.count.textContent = `${n} issue${n === 1 ? "" : "s"}`;
}

function renderCorrected(text) {
  els.corrected.textContent = text || "";
}

function renderHighlights(text, matches) {
  if (!text) {
    els.highlight.textContent = "";
    return;
  }
  if (!matches || matches.length === 0) {
    els.highlight.innerHTML = escapeHtml(text);
    return;
  }

  const sorted = [...matches].sort((a, b) => a.offset - b.offset);
  let out = "";
  let cursor = 0;

  for (const m of sorted) {
    const start = Math.max(0, Math.min(text.length, m.offset));
    const end = Math.max(0, Math.min(text.length, m.offset + m.length));

    if (start < cursor) continue; // overlapping; ignore later one

    out += escapeHtml(text.slice(cursor, start));
    out += `<span class="err" title="${escapeHtml(m.message || "Issue")}">${escapeHtml(
      text.slice(start, end) || ""
    )}</span>`;
    cursor = end;
  }

  out += escapeHtml(text.slice(cursor));
  els.highlight.innerHTML = out;
}

function renderSuggestions(text, matches) {
  els.suggestions.innerHTML = "";
  if (!matches || matches.length === 0) {
    els.suggestions.innerHTML = `<div class="issue"><div class="issueMsg">No issues found.</div></div>`;
    return;
  }

  const frag = document.createDocumentFragment();
  const sorted = [...matches].sort((a, b) => a.offset - b.offset);

  for (const m of sorted) {
    const issue = document.createElement("div");
    issue.className = "issue";

    const top = document.createElement("div");
    top.className = "issueTop";

    const msg = document.createElement("div");
    msg.className = "issueMsg";
    msg.textContent = m.message || "Suggestion";

    const rule = document.createElement("div");
    rule.className = "issueRule";
    rule.textContent = m.ruleId ? `Rule: ${m.ruleId}` : "Rule: —";

    top.appendChild(msg);
    top.appendChild(rule);
    issue.appendChild(top);

    const chips = document.createElement("div");
    chips.className = "chips";

    const reps = (m.replacements || []).slice(0, 7);
    if (reps.length === 0) {
      const none = document.createElement("div");
      none.className = "issueRule";
      none.style.marginTop = "8px";
      none.textContent = "No replacement suggestions for this issue.";
      issue.appendChild(none);
    } else {
      for (const r of reps) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "chip";
        chip.textContent = r;
        chip.addEventListener("click", () => applyReplacement(m, r));
        chips.appendChild(chip);
      }
      issue.appendChild(chips);
    }

    frag.appendChild(issue);
  }

  els.suggestions.appendChild(frag);
}

async function checkGrammar() {
  const text = els.text.value || "";
  setBusy(true, "Checking…");
  try {
    const res = await fetch("/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || "Request failed");

    lastResponse = data;
    renderCount(data.errors || 0);
    renderCorrected(data.corrected || "");
    renderHighlights(text, data.matches || []);
    renderSuggestions(text, data.matches || []);
    setBusy(false, "Done");
  } catch (e) {
    setBusy(false, "Error");
    els.suggestions.innerHTML = `<div class="issue"><div class="issueMsg">${escapeHtml(
      e?.message || String(e)
    )}</div></div>`;
  }
}

function applyReplacement(match, replacement) {
  const text = els.text.value || "";
  const start = Math.max(0, Math.min(text.length, match.offset));
  const end = Math.max(0, Math.min(text.length, match.offset + match.length));

  const next = text.slice(0, start) + replacement + text.slice(end);
  els.text.value = next;
  checkGrammar();
}

async function copyCorrected() {
  const t = els.corrected.textContent || "";
  if (!t) return;
  try {
    await navigator.clipboard.writeText(t);
    els.status.textContent = "Copied";
    setTimeout(() => (els.status.textContent = "Idle"), 900);
  } catch {
    // fallback
    const ta = document.createElement("textarea");
    ta.value = t;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    els.status.textContent = "Copied";
    setTimeout(() => (els.status.textContent = "Idle"), 900);
  }
}

els.checkBtn.addEventListener("click", checkGrammar);
els.copyBtn.addEventListener("click", copyCorrected);

// initial run
checkGrammar();
