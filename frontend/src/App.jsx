import './App.css'
import { useState } from 'react'

function App() {
  const [text, setText] = useState('She go to school everyday.')
  const [issues, setIssues] = useState([])
  const [isChecking, setIsChecking] = useState(false)

  function tokenize(input) {
    const tokens = []
    let current = ''
    for (const ch of input) {
      if (/\s/.test(ch)) {
        if (current) tokens.push(current)
        tokens.push(ch)
        current = ''
      } else if (/[.,!?;:]/.test(ch)) {
        if (current) tokens.push(current)
        tokens.push(ch)
        current = ''
      } else {
        current += ch
      }
    }
    if (current) tokens.push(current)
    return tokens
  }

  function joinTokens(tokens) {
    return tokens.join('')
  }

  function runChecks(input) {
    const results = []
    const lower = input.toLowerCase()

    const patterns = [
      {
        id: 'EVERYDAY_EVERY_DAY',
        message: '"everyday" (adjective) vs "every day" (adverb).',
        regex: /\beveryday\b/gi,
        severity: 'warning',
        suggestion: 'every day',
      },
      {
        id: 'THERE_THEIR',
        message: 'Confusion between "there" and "their".',
        regex: /\bthere (book|car|house|bag|friend)/gi,
        severity: 'error',
        suggestion: 'their',
      },
      {
        id: 'YOUR_YOU_RE',
        message: '"your" vs "you\'re".',
        regex: /\byour (welcome|right|wrong|smart)/gi,
        severity: 'warning',
        suggestion: "you're",
      },
      {
        id: 'ITS_IT_S',
        message: '"its" (possessive) vs "it\'s" (it is).',
        regex: /\bits (a|an|the|very|quite)/gi,
        severity: 'warning',
        suggestion: "it's",
      },
    ]

    for (const p of patterns) {
      let m
      while ((m = p.regex.exec(input)) !== null) {
        results.push({
          id: p.id,
          message: p.message,
          start: m.index,
          end: m.index + m[0].length,
          severity: p.severity,
          replacement: p.suggestion,
        })
      }
    }

    const tokens = tokenize(input)
    for (let i = 0; i < tokens.length - 2; i++) {
      const w1 = tokens[i]
      const w2 = tokens[i + 1]
      const w3 = tokens[i + 2]
      if (/\s/.test(w2)) continue

      const lowerW1 = w1.toLowerCase()
      const lowerW2 = w2.toLowerCase()

      if (['he', 'she', 'it'].includes(lowerW1) && lowerW2 === 'go') {
        const start = joinTokens(tokens.slice(0, i)).length
        const end = start + w1.length + w2.length + (tokens[i + 1] ? 0 : 0)
        results.push({
          id: 'HE_SHE_IT_GOES',
          message: 'For "he/she/it", use "goes" instead of "go".',
          start,
          end,
          severity: 'error',
          replacement: `${w1} goes`,
        })
      }

      if (['i', 'you', 'we', 'they'].includes(lowerW1) && lowerW2 === 'goes') {
        const start = joinTokens(tokens.slice(0, i)).length
        const end = start + w1.length + w2.length
        results.push({
          id: 'PLURAL_GO',
          message: 'With "I/you/we/they", use "go" instead of "goes".',
          start,
          end,
          severity: 'warning',
          replacement: `${w1} go`,
        })
      }
    }

    if (/^\s*[a-z]/.test(input)) {
      const firstCharIndex = input.search(/[A-Za-z]/)
      if (firstCharIndex >= 0) {
        results.push({
          id: 'START_CAPITAL',
          message: 'Sentences usually start with a capital letter.',
          start: firstCharIndex,
          end: firstCharIndex + 1,
          severity: 'warning',
        })
      }
    }

    if (!/[.!?]["']?\s*$/.test(input.trim()) && input.trim().length > 10) {
      const idx = input.trimEnd().length - 1
      results.push({
        id: 'END_PUNCTUATION',
        message: 'Consider ending the sentence with punctuation (., ?, !).',
        start: idx,
        end: idx + 1,
        severity: 'warning',
      })
    }

    return results.sort((a, b) => a.start - b.start)
  }

  function checkNow() {
    setIsChecking(true)
    setTimeout(() => {
      const res = runChecks(text)
      setIssues(res)
      setIsChecking(false)
    }, 0)
  }

  function applyReplacement(issue) {
    if (!issue.replacement) return
    const before = text.slice(0, issue.start)
    const after = text.slice(issue.end)
    const next = `${before}${issue.replacement}${after}`
    setText(next)
    const res = runChecks(next)
    setIssues(res)
  }

  function renderHighlighted() {
    if (!text) return <span style={{ color: '#6b7280' }}>Start typing to see suggestions…</span>
    if (!issues.length) return <span>{text}</span>

    const spans = []
    let cursor = 0
    for (const issue of issues) {
      if (issue.start > cursor) {
        spans.push(
          <span key={`plain-${cursor}`}>{text.slice(cursor, issue.start)}</span>,
        )
      }
      const cls = issue.severity === 'warning' ? 'token token--warning' : 'token'
      spans.push(
        <span key={`issue-${issue.start}-${issue.end}`} className={cls}>
          {text.slice(issue.start, issue.end)}
        </span>,
      )
      cursor = issue.end
    }
    if (cursor < text.length) {
      spans.push(<span key={`tail-${cursor}`}>{text.slice(cursor)}</span>)
    }
    return spans
  }

  return (
    <div className="page">
      <header className="header">
        <div>
          <h1 className="title">Grammar Checker – Frontend Only</h1>
          <p className="subtitle">
            React app that runs simple grammar checks entirely in your browser. No backend, no server.
          </p>
        </div>
        <div className="badge">Frontend-only demo</div>
      </header>

      <div className="layout">
        <section className="panel">
          <div className="labelRow">
            <span className="label">Input text</span>
            <div className="stats">
              <span className="pill">{text.length} chars</span>
              <span className="pill">{issues.length} issues</span>
            </div>
          </div>
          <textarea
            className="textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck="false"
          />
          <div className="toolbar">
            <button
              type="button"
              className="btn"
              onClick={checkNow}
              disabled={isChecking}
            >
              <span className="btnIcon">✔</span>
              {isChecking ? 'Checking…' : 'Check grammar'}
            </button>
            <button
              type="button"
              className="btn btnSecondary"
              onClick={() => {
                setText('')
                setIssues([])
              }}
            >
              Clear
            </button>
          </div>
        </section>

        <section className="panel panel--muted">
          <div className="panelTitle">Highlights</div>
          <div className="highlight">{renderHighlighted()}</div>
        </section>
      </div>

      <section className="panel panel--muted" style={{ marginTop: 14 }}>
        <div className="panelTitle">Suggestions</div>
        <div className="issues">
          {issues.length === 0 ? (
            <div className="issue">
              <div className="issueMessage">No issues found in this basic checker.</div>
              <div className="issueMeta">
                This is a lightweight demo – it only catches a few common patterns (everyday/every day, subject–verb
                agreement, etc.).
              </div>
            </div>
          ) : (
            issues.map((issue, idx) => (
              <div key={`${issue.id}-${idx}-${issue.start}`} className="issue">
                <div className="issueHeader">
                  <div className="issueMessage">{issue.message}</div>
                  <div className="issueMeta">
                    {issue.severity === 'error' ? 'Error' : 'Suggestion'} · {issue.id}
                  </div>
                </div>
                {issue.replacement && (
                  <div className="chips">
                    <button
                      type="button"
                      className="chip"
                      onClick={() => applyReplacement(issue)}
                    >
                      Apply: {issue.replacement}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      <footer className="footer">
        This React app is <strong>100% frontend</strong>. It uses simple rule-based checks in JavaScript instead of a
        heavy NLP engine, so it works even when you can&apos;t run a backend server.
        <br />
        For a more powerful checker, you can also run the Flask + LanguageTool backend version in this project.
      </footer>
    </div>
  )
}

export default App
