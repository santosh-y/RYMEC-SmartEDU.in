# SmartEdu – VTU Academic Performance Analytics System

**Rao Bahadur Y. Mahabaleswarappa Engineering College (RYMEC)**  
Role-based VTU 2022 academic performance analytics and early-risk intervention platform for Administrators and Computer Science & Engineering (CSE) Faculty.

---

## Key Features

- **Public & Role-Based Authentication (Firebase Auth + Firestore RBAC)**
  - Email/Password and Google Sign-In with automatic session role resolution (`admin` vs `faculty`).
  - Public login access auto-provisions verified Google faculty accounts while preserving administrator privileges via Firestore RBAC.
- **VTU 2022 Scheme CSE Curriculum (Semesters 1–8)**
  - Complete official VTU 2022 CSE subject catalog across Semesters 1–8 with subject codes, credits, semester filter tabs, and instant search.
  - 1,200-student synthetic CSE cohort (150 students per semester: 50 in Section A, 50 in Section B, 50 in Section C) evenly balanced across Academic Years `2024-25`, `2025-26`, and `2026-27`.
- **Interactive Analytics & Risk Predictions**
  - Section A vs B vs C SGPA/CGPA comparisons, semester-wise SGPA trends, academic risk distribution, attendance-band trend vs scatter charts, and subject pass percentages.
  - Point-in-time semester risk scoring and actionable faculty intervention recommendations.
- **Student Management & Spreadsheet Tools**
  - Add, edit, view, safely archive, and restore student records in Cloud Firestore with an administrator audit log.
  - Duplicate-protected `.xlsx` / `.xls` / `.csv` import and non-destructive uploaded spreadsheet row removal.
- **Light & Dark Theme Support**
  - Instant Light ↔ Dark theme toggle in the top navigation bar, login screen, and Settings with `localStorage` persistence.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Recharts
- **Backend / Database:** Firebase Authentication & Cloud Firestore (`firestore.rules` RBAC enforced)
- **Spreadsheets:** SheetJS (`xlsx`)

---

## Local Development

```bash
npm install
npm run dev
```

Build and type-check for production:

```bash
npm run lint
npm run build
```

---

## Deploying or Updating on Netlify & Vercel

### Option 1: Git-Connected Auto-Deploy (Recommended)
1. Push this repository to GitHub (`https://github.com/santosh-y/RYMEC-SmartEdu.git`).
2. Connect the repository in **Netlify** (`app.netlify.com`) or **Vercel** (`vercel.com/new`):
   - **Build Command:** `npm run build`
   - **Publish / Output Directory:** `dist`
   - `netlify.toml`, `public/_redirects`, and `vercel.json` are included so client-side routes (`/login`, `/admin`, `/faculty`) rewrite cleanly to `index.html`.
3. Every future push to `main` automatically updates your live Netlify/Vercel site.

### Option 2: Manual Update to an Existing Netlify Site
1. Download/export the project, then run `npm install && npm run build` locally to generate the `dist/` folder.
2. Open your site in **Netlify → Deploys** and drag and drop the `dist/` folder (or run `npx netlify deploy --prod --dir=dist`).

### Required: Authorize Your Live Domain in Firebase Authentication
- Open [Firebase Console](https://console.firebase.google.com/) and select project **`handy-cinema-x4cnq`**.
- Go to **Authentication → Settings → Authorized domains**.
- Click **Add domain** and add `rymec-smartedu-in.netlify.app` (and any `*.vercel.app` domain you deploy).
- Without adding your live hostname here, Google Sign-In will fail with an unauthorized domain error.

