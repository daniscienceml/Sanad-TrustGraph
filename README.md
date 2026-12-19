<div align="center">
  <img src="public/assets/aistudio/Sanad-Tu-Concept1-Calligraphic__1__39c4c535.png" alt="Sanad 信途 logo" width="96" />
  <h1>Sanad 信途 · TrustGraph</h1>
  <p><strong>Verified paths for study abroad, in your own language.</strong></p>
  <p>
    <em>Sanad</em> (سند) means proof or verified document in Urdu and Arabic ·
    <em>信途</em> means trusted path in Chinese.
  </p>
  <p>
    <a href="https://ais-pre-o7j5gr5z2f325erehniryd-875894321902.asia-east1.run.app">Live Working Demo</a>
    ·
    <a href="#features">Features</a>
    ·
    <a href="#architecture">Architecture</a>
    ·
    <a href="#getting-started">Getting Started</a>
    ·
    <a href="competition-kit/">Competition Kit</a>
  </p>
</div>

---

## Why Sanad 信途 Exists

Prospective and current international students — especially along the **Pakistan → China** corridor — often depend on paid agents, forwarded chat messages, and word of mouth. Scams, outdated visa rules, and scattered alumni advice cost real money and peace of mind.

**Core Principle:** *Nothing is presented as fact unless it is attached to a source.* When something cannot be verified from the knowledge graph, Sanad says so clearly and logs the gap for review.

- **Languages:** English, **Urdu (full RTL layout with Noto Nastaliq Urdu)**, and **Simplified Chinese** (Noto Sans SC).
- **Audience:** Students (prospective & current), alumni contributors, parents/guardians, and community administrators.
- **Pilot Corridor:** Pakistan → China (data model ready for additional corridors).

> **Sample Data Notice:** Every seeded record in this repository is explicitly marked `isSample: true` and `status: "needs_review"`, and the interface displays a persistent banner until entries are replaced and verified against official sources in **Admin Mode (`/admin`)**.

---

## Features

### Tier 1 — Core Verification & Planning
- **Ask Sanad (`/ask`):** Retrieval-first Q&A grounded strictly in knowledge graph records, inline citation chips opening a Citation Drawer, expandable *"Show how this was verified"* trace, shareable question links, and offline retrieval-only fallback.
- **Check a Claim (`/check-claim`):** Paste any agent message or promise to test it against **12 scam red-flag patterns** and cross-check claims against graph facts.
- **Alumni Match (`/alumni`):** Transparent, rule-based matching against anonymized alumni journeys with clear shared attributes and differences.
- **First 90 Days Planner (`/plan`):** Generates a dated arrival timeline, deduplicated document checklist, completion tracking, and **RFC 5545 `.ics` calendar export**.

### Tier 2 — Exploration, Community & Graph
- **Explore (`/explore/*`):** Universities, Scholarships, Cities, Living Costs, **20 trilingual Glossary terms**, and side-by-side **Compare** view.
- **Community Q&A (`/community`):** Peer discussions visually separated from verified official facts.
- **Contribute (`/contribute`):** Submit tips or corrections directly to the Admin review queue (never published straight as fact).
- **Knowledge Graph Explorer (`/graph`):** Interactive `d3-force` graph connecting universities, scholarships, cities, facts, and sources.

### Tier 3 — Governance, Safety, Insights & PWA
- **Safety Center (`/safety`):** Red-flag guide and emergency contact placeholders.
- **My Space (`/my-space`):** Saved bookmarks, questions, and progress stored locally.
- **Admin Review Queue (`/admin`):** Approve/reject submissions, flag sample records, and export the knowledge graph JSON.
- **Insights (`/insights`):** Local usage analytics (`recharts`), 5-question trilingual usability survey, multi-tester session merge/import, and CSV/JSON export.
- **How It Works (`/how-it-works`):** Visual 6-step verification architecture and built-in **3-minute Guided Demo** (`/how-it-works?tour=1`).
- **Accessibility & PWA (`/settings`):** Text size scaling, high-contrast mode, reduced motion, Urdu numerals toggle, offline Workbox service worker, and install support.

---

## Architecture

```mermaid
flowchart LR
    A["Official & Alumni Sources"] --> B["Knowledge Graph<br/>(Entities · Facts · Status)"]
    B --> C["Multilingual Retrieval<br/>(EN / UR RTL / ZH)"]
    C --> D["Stateless Proxy<br/>POST /api/assistant"]
    D --> E["Grounded Answer +<br/>Inline Citations & Gaps"]
    E --> F["Community & Admin<br/>Review Loop"]
    F --> B
```

### Verification & Security Guardrails
- **Server-side proxy only:** API keys stay in server environment variables (`server.ts`), never in browser code.
- **Stateless requests:** User questions, bookmarks, and checklists stay in the browser (`localStorage` with safe in-memory fallback).
- **Schema validation:** Request payloads and structured responses are validated with **Zod**.
- **Prompt-injection resistance:** Pasted messages and user queries are treated strictly as untrusted data.
- **Graceful offline mode:** Automatically switches to local retrieval-only results when offline or if the live assistant is unavailable.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router 7, Zustand, Framer Motion, Lucide React
- **Visualization:** `d3-force` (knowledge graph), `recharts` (insights charts)
- **Validation & Dates:** Zod, `date-fns`
- **PWA:** `vite-plugin-pwa` (Workbox service worker + Web App Manifest)
- **Backend:** Express + `tsx` (`server.ts`) mounting Vite middleware in development and exposing `GET /api/health` and `POST /api/assistant`
- **AI SDK:** `@google/genai` (server-side proxy only, configured via `GEMINI_API_KEY` and optional `SANAD_MODEL`)

---

## Project Structure

```text
.
├── server.ts                          # Express server, /api/health, stateless /api/assistant proxy
├── index.html                         # Trilingual fonts, meta tags, favicon
├── vite.config.ts                     # Vite + PWA + chunk splitting config
├── public/                            # App icons & uploaded Sanad logo
├── src/
│   ├── App.tsx                        # Route definitions & lazy-loaded pages
│   ├── index.css                      # Theme tokens, RTL Nastaliq styling, accessibility rules
│   ├── lib/llmClient.ts               # Grounding rules & Zod-validated assistant adapter
│   ├── logic/                         # Pure testable modules (retrieval, claimChecker, alumniMatch, planner, validation)
│   ├── logic/__tests__/core.test.ts   # Automated unit tests
│   ├── data/                          # i18n dictionaries & sample-labeled seed dataset
│   ├── store/useAppStore.ts           # Zustand state store + safe localStorage persistence
│   ├── components/                    # Reusable UI primitives, layout shell, onboarding, modals
│   └── pages/                         # All 15 application views
└── competition-kit/                   # Submission docs, sample export, run logs & demo MP4
```

---

## Getting Started

### Prerequisites
- Node.js 20+ (tested on Node `v22.24.0`)
- npm

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and fill in your values:
```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="YOUR_API_KEY"
SANAD_MODEL="gemini-helium"
APP_URL="http://localhost:3000"
```

> **Note:** The app works in **retrieval-only mode** even without an API key configured — all search, claim checks, alumni matching, 90-day planning, graph exploration, and offline caching work locally.

### 3. Run in development
```bash
npm run dev
```
The server runs on `http://localhost:3000`.

### 4. Available scripts
| Command | Description |
| --- | --- |
| `npm run dev` | Start Express + Vite dev server on port 3000 |
| `npm test` | Run core logic unit tests (`src/logic/__tests__/core.test.ts`) |
| `npm run lint` | Run TypeScript type check (`tsc --noEmit`) |
| `npm run build` | Build production bundle + Workbox PWA into `dist/` |
| `npm start` | Start production server (`node --import tsx server.ts`) |

---

## Current Verification Status

- `npm test` → `All Sanad core logic tests passed.`
- `npm run lint` (`tsc --noEmit`) → Exit code `0`
- `npm run build` → Built cleanly with Workbox PWA (`dist/sw.js`, `26` precached entries)

---

## Roadmap

1. **Official source verification:** Replace sample entries in `/admin` with dated, verified official embassy, CSC, and university URLs.
2. **Verified alumni & cloud sync:** Add opt-in user accounts, cloud persistence, and verified `.edu.cn` alumni badges.
3. **Community moderation roles:** Enable student societies to review outdated rules and resolve logged knowledge gaps.
4. **Live rule-change alerts:** Notify students automatically when visa or scholarship deadlines change.
5. **Additional corridors:** Expand beyond Pakistan → China to UK, Germany, Malaysia, and more.

---

## Competition Kit

Supporting documents, real build/test logs, the sample knowledge graph export, usability testing script, outreach templates, social launch captions, and the 84-second demo video are located in [`competition-kit/`](competition-kit/).

---

## Disclaimer & License

Sanad 信途 provides structured guidance and source verification tools — **not** legal, financial, or immigration advice. Always confirm time-sensitive requirements directly with the relevant official embassy, scholarship council, or university.

Licensed under the **Apache License 2.0** (SPDX-License-Identifier: `Apache-2.0`).
