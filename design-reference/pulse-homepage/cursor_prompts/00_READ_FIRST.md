# Cursor stage 00 — Reference lock and visual gap audit (NO CODE CHANGES)

You must inspect every file under `design-reference/pulse-homepage/`. Read `README_START_HERE.md`, study `references/01_ACTUAL_HOMEPAGE_ONLY.png`, `references/12_NUMBERED_HOMEPAGE_MAP.png`, `technical/HERO_CUTOUT_EXPLAINED.png` and `technical/HeroCutoutReference.tsx`. Compare these to the CURRENT homepage in a browser. Report the ten most obvious mismatches, with actual code file locations.

Important distinctions:
- User-approved 1637x961 image is a composite. **Top 588px = public homepage**. Bottom dashboard examples + component strip are NOT homepage sections.
- The media image has two concave cutouts, NOT a rectangle.
- The attached design has pink accents but the approved CURRENT palette is light-blue `#70C9F8`.
- No scrolling of the normal desktop homepage, no generic sections added.

Determine the actual routes and component locations and explain where existing code can be reused. Identify how to capture a screenshot at 1637x588 (deviceScaleFactor 1). Create `docs/PULSE_VISUAL_CONTRACT.md` with the reference files and acceptance criteria, but no visual code changes. Do not modify business logic, database, auth, Meta/Stripe integrations, or configuration. At the end, output current screenshot paths and mismatches, and STOP. Do not run Stage 01 automatically.
