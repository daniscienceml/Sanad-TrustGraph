# Sanad 信途 · TrustGraph — Project Links & Proof of Progress

**Project Name:** Sanad 信途 · TrustGraph  
**Tagline:** *Verified paths for study abroad, in your own language.*  
**Name Meaning:** *Sanad* (سند) means proof or verified document in Urdu and Arabic; *信途* means trusted path in Chinese.  
**Pilot Corridor:** Pakistan → China (architecture designed for additional corridors).  
**Supported Languages:** English, Urdu (full right-to-left layout with Noto Nastaliq Urdu), Simplified Chinese.

---

## 1. Product, Repository & Demo Links

- **Working Demo Link (Shared Preview):** `https://ais-pre-o7j5gr5z2f325erehniryd-875894321902.asia-east1.run.app`
- **Development Preview Link:** `https://ais-dev-o7j5gr5z2f325erehniryd-875894321902.asia-east1.run.app`
- **Public Published Production Link:** `[Paste your published URL after clicking Publish]`
- **GitHub Repository URL:** `[Paste your GitHub repository URL after connecting via GitHub export]`
- **Contact Email:** `dani.ai.practitioner@gmail.com`

> **Tip:** Before submitting, open your published production URL in an incognito browser window to confirm judges can access it without signing in.

---

## 2. Implemented Features Summary (All 3 Tiers Complete)

### Tier 1 — Core Student Verification Experience
- **Home (`/`)** — Calm hero search, corridor selector, three trust principles, quick-start cards, live source-coverage meter, recently reviewed records, and link to the 3-minute guided demo.
- **Ask Sanad (`/ask`)** — Retrieval-first question answering grounded strictly in knowledge graph records, inline citation chips opening the Citation Drawer, expandable *"Show how this was verified"* trace, shareable question links, and graceful offline/retrieval-only fallback.
- **Check a Claim (`/check-claim`)** — Paste suspicious agent messages, promises, or scholarship offers to scan against 12 scam red-flag patterns and cross-check against knowledge graph records.
- **Alumni Match (`/alumni`)** — Transparent, rule-based matching against anonymized alumni journeys with clear shared attributes and differences (no black-box ranking).
- **First 90 Days Planner (`/plan`)** — Enter an arrival date to generate a dated timeline of arrival tasks, a deduplicated document checklist, completion tracking, and an RFC 5545 `.ics` calendar export.

### Tier 2 — Exploration, Community & Graph
- **Explore (`/explore/*`)** — Browse **Universities**, **Scholarships**, **Cities**, **Costs**, **Glossary** (20 trilingual terms), and side-by-side **Compare** view.
- **Community Q&A (`/community`)** — Student threads clearly separated from official verified facts.
- **Contribute (`/contribute`)** — Submit new tips or corrections into the Admin review queue (never published straight as verified fact).
- **Knowledge Graph Explorer (`/graph`)** — Interactive force-directed graph (`d3-force`) connecting entities, scholarships, cities, facts, and sources.

### Tier 3 — Governance, Safety, Insights & PWA
- **Safety Center (`/safety`)** — Scam red flags, emergency contact placeholders, and reporting guidance.
- **My Space (`/my-space`)** — Locally saved bookmarks, questions, and progress.
- **Admin Review Queue (`/admin`)** — Review/approve/reject submissions, flag sample records, and export the full knowledge graph JSON.
- **Insights (`/insights`)** — Local usage charts (`recharts`), 5-question trilingual usability survey, multi-tester session merge/import, and CSV/JSON export.
- **How It Works (`/how-it-works`)** — Visual 6-step verification architecture and built-in **3-minute Guided Demo** tour (`?tour=1`).
- **Settings (`/settings`)** — Language (EN/UR/ZH), Urdu numerals toggle, text size scaling, high-contrast mode, reduced motion, and data reset.
- **Installable Offline-Ready PWA** — Web App Manifest, Workbox service worker, custom icons, and iOS/desktop install instructions.

---

## 3. Actual Dataset Snapshot (Sample-Labeled)

Exported directly from `src/data/seedData.ts` (see `08-sample-knowledge-graph-export.json`). Every seeded item carries `isSample: true` and `status: "needs_review"`, and the app displays a persistent banner so nothing unverified is ever misrepresented as official fact:

| Record Type | Count |
| --- | ---: |
| Sources | 8 |
| Entities (universities, scholarships, cities) | 11 |
| Facts | 12 |
| Anonymized Alumni Journeys | 4 |
| Arrival Tasks (First 90 Days) | 30 |
| Trilingual Glossary Terms | 20 |
| Cost Items | 10 |
| Scam Red-Flag Patterns | 12 |
| Safety Contact Placeholders | 3 |
| Community Threads | 5 |

---

## 4. Real Verification & Build Logs

The complete terminal output captured on `2026-12-19` is saved in **`01b-real-run-logs.txt`**:
- **`npm test`** (`tsx src/logic/__tests__/core.test.ts`): `All Sanad core logic tests passed.`
- **`npm run lint`** (`tsc --noEmit`): Exit status `0` (zero TypeScript errors).
- **`npm run build`** (`vite build` + PWA Workbox generation): Built cleanly in `1.82s` with `26` precached entries (`dist/sw.js`).

---

## 5. Recommended Screenshots to Attach Alongside This File

1. Home screen (`/`) in **English** and **Urdu (RTL)** showing the trilingual layout.
2. **Ask Sanad** (`/ask`) with an answer, inline citation badges, and *"Show how this was verified"* expanded.
3. **Check a Claim** (`/check-claim`) highlighting detected scam red flags.
4. **First 90 Days Planner** (`/plan`) with the generated dated checklist.
5. **Knowledge Graph Explorer** (`/graph`) showing source-to-entity links.
6. **Admin Queue** (`/admin`) or **Insights** (`/insights`) showing governance and survey export.
