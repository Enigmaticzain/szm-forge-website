# SZM Forge website — continuation notes

## Completed
- Homepage cinematic chapters, Explore sections, closing section and footer.
- Pen-plotter lessons moved into documentation (`/help/walkthrough`).
- Gearbox 3D framing: projection `setViewOffset` pushes the assembly right of the headline on wide screens; portrait keeps it centred under the copy.
- Shared inner-page system: `web/src/styles/pages.css` + `web/src/components/pg.tsx` (Mark, Status, SectionHead).
- New pages: `/zero` (ZERO — An OS by SZM, interactive layer stack, disabled download until a verified build exists), `/features` (status-labelled ledger), `/about`, `/releases` (reads the live release catalog).
- Pricing rewritten: free public preview stated plainly; future plans come from the API, are labelled "Planned" and have no prices.
- Product page refreshed into the same system. ZERO is in the main nav; Features, Release history and About are in the footer.

## Design decisions
- Graphite / ivory / amber only. Archivo display type plus IBM Plex Mono labels. Hairline rules, no cards.
- Status vocabulary: Available now (amber dot), Experimental (outline), Planned (dashed).
- No invented prices, dates, customers, benchmarks or download links. ZERO benefits are described as goals, not guarantees.

## Next steps
1. Restyle the Download, Support, Account and Help pages to `pg-*` (they still use the older `ui.tsx` look).
2. Add a ZERO download panel to `/download` once the release manifest has an OS channel.
3. Run `npm run typecheck && npm run test && npm run build` from the root before any deploy. Nothing has been deployed.
