# SZM Forge website — continuation notes

## Completed
- Integrated all v0 development (`de03de08`, `12f28968`, `809f0f2a`) into `Enigmaticzain/szm-forge-website` on `integration/v0-latest-development`.
- Cinematic six-chapter homepage (`Imagination`, `Design`, `Assembly`, `Simulation`, `Intelligence`, `Creation`) with scroll-driven transitions, 22 WebP assets, interactive Three.js planetary gearbox (`GearboxScene` with `setViewOffset` framing and black/steel/amber materials + cutaway faces), and `Explore` + closing sections.
- Pen-plotter cinematic walkthrough preserved inside documentation at `/help/walkthrough` and linked from `/help`.
- Shared inner-page system (`web/src/components/pg.tsx`, `web/src/styles/pages.css`) applied to `/zero`, `/features`, `/about`, `/releases`, `/product`, `/pricing`, and `/download`.
- ZERO-only distribution messaging and disabled download state unified across homepage CTAs, `/zero`, `/download`, `/product`, `/features`, and `/pricing`.
- Original Express backend, SQLite migrations, auth, support tickets, release manifest API, Stripe billing gates (`SZM_PAYMENTS_ENABLED=false`), and shared contracts preserved untouched.

## Remaining discrepancies & known gaps
- `/download` uses a static disabled ZERO button and does not yet query `/api/releases`; wire `/download` and `/zero` to the manifest once a ZERO OS image channel is defined.
- `Support`, `Account`, `Help` (`/help`), `Guide`, `EarlyAccess`, and auth pages still use the earlier `ui.tsx` styling rather than `pg-*`.
- Legacy `ForgeExperience.tsx` and `lib/platform.ts` remain intact to preserve existing tests and prior functionality.

## Next development priorities
1. Wire `/download` and `/zero` to `/api/releases` with a dedicated ZERO OS image schema and SHA-256 verification once a verified build exists.
2. Migrate remaining portal pages (`Support`, `Account`, `Help`, `EarlyAccess`, auth screens) to the `pg-*` design system while keeping all backend contracts and WCAG accessibility intact.
3. Add route/smoke tests covering `/`, `/zero`, `/features`, `/about`, `/releases`, `/download`, and `/help/walkthrough` (including `GearboxScene` WebGL fallback).
4. Visually inspect desktop, tablet, and mobile layouts before merging or deploying.
