# Shortlist — ATS Resume Coach

Help job applicants fix why resumes fail ATS shortlists: keyword gaps, format risks, typos, and ATS-friendly suggestions. Edit the resume and download a clean PDF.

## Stack

- React + Vite (JavaScript)
- Bootstrap 5 + custom theme
- Firebase Auth, Firestore, Storage (optional)
- Mock ATS analysis in `src/lib/mockAnalyze.js` (swap for OpenAI later)
- jsPDF for resume download

## Quick start (demo mode — no Firebase)

Demo mode stores auth, resumes, and analyses in `localStorage`. Auth still updates live in the UI (and across browser tabs).

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

1. Sign up with any email/password (min 6 chars)
2. Go to **Analyze** → upload `.pdf` / `.docx` / `.txt` (or paste text)
3. Click **Use sample JD** or paste a real job description
4. Review results → **Edit resume** → apply keywords → **Download PDF**

`.env` ships with `VITE_USE_DEMO=true`.

### Uploads

- **PDF**: extracted with PDF.js (works for text-based resumes)
- **DOCX**: supported via Mammoth
- **Scanned/image PDFs**: paste text manually (OCR not included yet)

### Keyword apply + download

- Missing keywords are added as skill **bullets** (and a short summary sentence when a summary exists)
- Download rebuilds your resume sections into an ATS-friendly PDF (same content you edited — not a random blank template)

**You do not need Firebase Storage** (that often asks for the Blaze upgrade). Shortlist extracts resume text in the browser and saves it in **Firestore**. Auth + Firestore on the free Spark plan is enough.

## Connect live Firebase Auth (realtime)

1. Create a project at [Firebase Console](https://console.firebase.google.com)
2. Enable **Authentication** → Email/Password
3. Create a **Firestore** database (test mode is fine while developing)
4. Skip **Storage** unless you later upgrade and want raw file uploads
5. Register a Web app and copy the config
6. Put values in `.env`:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_USE_DEMO=false
```

7. (Optional) Deploy `firestore.rules` when you leave test mode
8. Restart `npm run dev`

With `VITE_USE_DEMO=false`, sign-in uses Firebase Auth and `onAuthStateChanged` keeps the session live in realtime.

## Project layout

```
src/
  components/     Navbar, ProtectedRoute, ScoreRing
  context/        AuthContext
  lib/
    firebase.js       Firebase init + demo flag
    demoStore.js      localStorage stand-in for Auth/Firestore/Storage
    data.js           Shared API used by pages
    mockAnalyze.js    Mock ATS engine
    parseResume.js    PDF (pdf.js) / DOCX / TXT extract
    resumeSections.js Section parse, rebuild, skill phrasing
    downloadPdf.js    PDF export from edited sections
  pages/          Home, auth, Dashboard, Analyze, Results, Editor
```

## Firestore shape

- `users/{uid}` — `name`, `email`, `createdAt`
- `resumes/{id}` — `userId`, `title`, `content`, `rawText`, `storagePath`, `fileName`, `updatedAt`
- `analyses/{id}` — `userId`, `resumeId`, `jdText`, `result`, `matchScore`, `resumeTitle`, `createdAt`

Storage path: `resumes/{uid}/...`

## Plug in ChatGPT / OpenAI later

`analyzeResume(resumeText, jdText)` in [`src/lib/mockAnalyze.js`](src/lib/mockAnalyze.js) already returns:

```js
{
  matchScore,
  missingKeywords,
  matchedKeywords,
  formatIssues,
  typos,
  suggestions,
}
```

Replace the function body with a `fetch` to your backend (keep the API key server-side) that returns the same shape. No page changes required.

Example sketch:

```js
export async function analyzeResume(resumeText, jdText) {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resumeText, jdText }),
  })
  if (!res.ok) throw new Error('Analysis failed')
  return res.json()
}
```

## Scripts

| Command        | Description              |
|----------------|--------------------------|
| `npm run dev`  | Local development server |
| `npm run build`| Production build         |
| `npm run preview` | Preview production build |

## License

Private / your project — use freely for learning and shipping.
