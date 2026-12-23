# CarePulse & ClaimShield (`react-example`)

End-to-End Hospital-to-Settlement Insurance Companion, Scoped Policy AI, Dispute Platform & Insurer Insights.

## 1. Implemented Features
- **5-Stage Guided Workflow**: Admission & Claim, TPA & Policy AI, Discharge & FnF Settlement, Dispute Trail & Ombudsman, and Verdict & Insurer Insights.
- **Dynamic Region & Jurisdiction Engine**: Configurable presets for India (IRDAI / Bima Bharosa / Insurance Ombudsman / Insurance Samadhan), United States (DOI / ERISA / External Review / Patient Advocate Foundation), and custom regions.
- **Client-Side PDF Text Extraction & Low-Token Pipeline**: `pdfjs-dist` browser-based page-by-page extraction, running header/footer filtering, topic tagging (`inclusions`, `exclusions`, `waiting_periods`, `sub_limits`, `tpa_contacts`, `dispute_appeal`, `evidence`), and low-text/scanned page fallback.
- **Customer-Scoped Gemini AI Companion**: Powered by `gemini-3.5-flash-lite` via `@google/genai` with per-customer data isolation and no `.md` labels in the UI.
- **Firebase Firestore Persistence**: Real-time sync across 4 collections (`cases`, `verdictLearnings`, `regionRules`, `knowledge_sources`) with automatic `localStorage` fallback.
- **Cloudflare R2 Storage & On-Demand Downloads**: Case attachment management with R2 object keys (`cases/{caseId}/{sourceId}/{fileName}`) and local fallback blob/object URL downloads.
- **B2B Insurer Process Analytics**: Aggregates settlement outcomes and friction categories from `verdictLearnings`.
- **Live Preview Embed & Source Code Export**: Sandboxed `srcDoc` iframe preview and 1-click `.tar.gz` archive download.

## 2. Tech Stack
- **Frontend**: React (`^19.0.1`), React DOM (`^19.0.1`), Vite (`^8.3.0`, `@vitejs/plugin-react: ^6.1.1`), Tailwind CSS (`^4.3.3`, `@tailwindcss/vite: ^4.3.3`), Lucide React (`^0.546.0`), Motion (`^12.23.24`), `pdfjs-dist` (`3.11.174`), Firebase (`^13.5.0`), TypeScript (`^7.0.2`).
- **AI & Runtime**: `@google/genai` (`^2.4.0`), Express (`^4.21.2`), Dotenv (`^17.2.3`).

## 3. Architecture & Folder Structure
- **Frontend Entrypoint**: `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`.
- **Components**: `src/components/TopNav.tsx`, `src/components/NewCaseModalUpload.tsx`.
- **Utilities**: `src/utils/pdfExtractor.ts`.
- **Config & Rules**: `firebase-applet-config.json`, `firestore.rules`, `metadata.json`, `vite.config.ts`, `tsconfig.json`.
- **Storage & Collections**: Firebase Firestore collections and Cloudflare R2 object vault keys (`cases/{caseId}/{sourceId}/{fileName}`).

## 4. AI & Gateway Setup
- **Model**: `gemini-3.5-flash-lite` via `@google/genai` SDK (`ai.models.generateContent`).
- Direct API client initialization using runtime API keys, with a warm conversational fallback when the key is missing, invalid, or offline.

## 5. Configuration & Required Runtime Secrets
- **Non-secret config**: `firebase-applet-config.json` (`projectId`, `appId`, `authDomain`, `storageBucket`, `firestoreDatabaseId`).
- **Required env vars / runtime secrets**: `GEMINI_API_KEY`, `APP_URL`, `VITE_FIREBASE_*` (optional when using provisioned config), `CF_ACCOUNT_ID`, `CF_GATEWAY_ID`, `CF_API_TOKEN` (if applicable).

## 6. Available Scripts (`package.json`)
- `npm run dev` (`vite --port=3000 --host=0.0.0.0`)
- `npm run build` (`vite build`)
- `npm run preview` (`vite preview`)
- `npm run clean` (`rm -rf dist server.js`)
- `npm run lint` (`tsc --noEmit`)
