# Tasks: Avidity Carpool

| Field | Value |
| :--- | :--- |
| **Document Type** | Task Registry & Operational Roadmap |
| **App Name** | Avidity Carpool (`aviditycarpool.dautovic.com`) |
| **Current Version** | 2.0.0 |
| **Status** | Active & Deployed |
| **Last Updated** | 2026-12-31 |

---

## 1. Immediate Next Steps / Active Sprint

- None.

---

## 2. Blocked / Open Questions

- *(None currently blocking)*

---

## 3. Completed Milestones

- [x] **v2.1 Personal Design System, Master-Detail Settings & Polish Pass:** Migrated dark mode to pure neutral `#0a0a0a` desktop / `#000000` mobile OLED with `#121212` cards, flattened inner borders, `#4d7cc7`/`#3d6bb0` accents, HIG font stack, scoped 1x/HiDPI rendering, zero `!important`, zero underlines, and `ds-footnote` scaling. Shipped responsive 2-pane desktop / 2-level mobile drill-down **Settings** dialog (`Theme` Auto/Light/Dark, `App Zoom` 100%–160%, `Text Size` Default/Large, `Practices View` Cards/Scan, `Default Maps App` Auto/Apple/Google/Waze, `Notifications`, `General & Account`, automatic `version.year.month.day.number` footer stamp). Decluttered desktop header (`[Alerts] [Eye] [?] [Settings]`), redesigned mobile `···` menu as a grouped iOS-style popover, removed hairline borders from all pills/badges/selects/segmented bars across all tabs, fixed double `<select>` chevrons, calmed nested `Needs Sub` amber boxes, standardized modals on native `<dialog>`, added `ErrorBoundary`, `aria-live` Undo action toast, offline banner, coarse-pointer hit areas, schedule unit tests, light-mode contrast fixes, and single-card scroll-tracking active header tint. *(Completed: 2026-12-31)*
- [x] **v2.0 Web Push Alerts, Consolidated Round-Trip Cards & Guides:** Shipped Firebase Blaze Cloud Functions v2 (`onPracticeUpdatedNeedsSub`, `nightBeforeCarpoolSweep`, `sendTestPushToSelf`), native FCM service worker, auto-consolidated `⇄ TO & FROM` practice cards, Guest Riders, strict `firestore.rules`, and User/Admin HTML guides synced to Google Drive. *(Completed: 2026-11-27)*
- [x] **v1.0 Core Carpool PWA Launch:** Deployed React 19 + Vite 7 + Tailwind v4 + Firebase Auth/Firestore PWA to GitHub Pages (`aviditycarpool.dautovic.com`) with transactional seat/driver claims and multi-parent roster support. *(Completed: 2026-11-13)*

---

*Avidity Carpool • Tasks • 2026-12-31*
