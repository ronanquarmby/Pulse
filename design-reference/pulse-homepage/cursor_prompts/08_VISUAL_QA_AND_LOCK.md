# Cursor stage 08 — Screenshot audit and visually lock approved homepage

Use `references/01_ACTUAL_HOMEPAGE_ONLY.png` as ground-truth geometry; `references/12_NUMBERED_HOMEPAGE_MAP.png` for regions; `technical/HERO_CUTOUT_EXPLAINED.png` for negative spaces.

Launch local app and CAPTURE REAL screenshots with Playwright at:
- 1637x588 (device scale 1; reference comparison),
- 1440x900,
- 1280x720,
- 390x844,
- 375x667.

Run `technical/visual_compare.py <actual-screenshot> --out <output-folder>` or equivalent and inspect half-overlay and edge geometry differences. Since media source and pink-to-blue accent colours intentionally differ, don't require global exact pixel match. Instead inspect relative geometry, component placements and silhouettes.

BLOCK completion if ANY of the following persists:
- media still a rectangle; left/right cutouts absent or angular;
- lower-left and right cards incorrectly placed;
- hero not dominant or scaled to a small centered square;
- thumbnails offscreen or not stacked at right edge of media;
- menu/logo/nav significantly unlike screenshot;
- right panel stacked under hero on desktop;
- pink/purple left in active theme;
- unrelated dashboard mockups shown below homepage;
- essential buttons inert;
- document scroll present on supported standard desktop viewport;
- keyboard focus inaccessible, extreme mobile clipping;
- application production safety flags changed.

Run existing lint/typecheck/unit tests and pertinent UI tests. Save screenshots under `docs/visual-regression/pulse-homepage/` and document every material remaining mismatch. Add screenshot comparison to existing CI only if stable and safe; don't add a flaky hard pixel-match over variable media. Lock design tokens and shape as source-of-truth in `docs/PULSE_VISUAL_CONTRACT.md`.

STOP. Do not begin database, Meta or AI backend stages.
