# Grammar Checker (Flask + LanguageTool)

Demo-ready grammar checker with:

- Flask backend (`POST /check`)
- LanguageTool NLP engine (grammar + style suggestions)
- Frontend served by Flask with red highlights + click-to-apply suggestions
- Separate **React-only frontend** (no backend) with basic rule-based grammar hints

## Quick start (macOS / zsh)

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:5050` in your browser.

## Quick start (Windows / PowerShell)

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
py app.py
```

Open `http://127.0.0.1:5050` in your browser.

If PowerShell blocks activation:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

## API

`POST /check`

Body:

```json
{ "text": "She go to school everyday" }
```

Response includes:

- `corrected`: fully corrected text
- `matches`: issues with `offset`, `length`, `message`, `replacements`

## Notes

- Default mode is `LT_MODE=auto`: try **Public API** first, and if rate-limited/unavailable it falls back to **local** LanguageTool.
- Force modes:

```bash
LT_MODE=public python app.py
LT_MODE=local python app.py
```

Windows env var equivalents:

```powershell
$env:LT_MODE="public"; py app.py
$env:LT_MODE="local";  py app.py
```

## React-only frontend (no backend)

If you need something that runs **only in the browser** (e.g. school Windows laptop where you can&apos;t run Python servers), use the React app in `frontend/`.

### Run (macOS / Linux / Windows with Node.js)

```bash
cd frontend
npm install
npm run dev
```

Then open the printed `http://localhost:5173` URL in your browser.

This React app:

- Does **not** call any backend or external API.
- Uses a few **simple JavaScript rules** (common mistakes like `everyday` vs `every day`, basic subject–verb agreement for `go/goes`, missing capitalization, missing end punctuation, etc.).
- Highlights suspicious text in color and shows short suggestions you can click to apply.
