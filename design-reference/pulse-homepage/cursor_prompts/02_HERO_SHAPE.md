# Cursor stage 02 — Rebuild EXACT HERO CUTOUT (critical blocker)

Visual references: `references/03_ALL_HERO_MEDIA_AND_NOTCHES.png`, `references/04_MEDIA_SHAPE_DETAIL.png`, `technical/HERO_CUTOUT_EXPLAINED.png`, `technical/WRONG_VS_RIGHT_HERO.png`.

Current problem: the media is being rendered as a generic rectangle. STOP DOING THAT. The approved reference uses a bespoke asymmetrical silhouette with TWO concave notches:
- A lower-left sculpted wave/step to accommodate the oversized white headline card.
- A lower-right inset with a vertical edge and rounded inside corner to accommodate the white feature card.

The scalable traced media path is in `technical/HERO_CUTOUT_PATH.svg`. Use `technical/HeroCutoutReference.tsx` as a coding guide; preserve SVG `viewBox="0 0 982 458"`, `preserveAspectRatio="none"` for the silhouette, and clip a CLEAN image/video into the path. Do NOT substitute a rounded rectangle, plain `clip-path: polygon` with angular corners, or a square hero. Do not bake text, UI controls, or white floating cards into the hero photo. Keep actual photo/video layer separate from controls and cards.

The parent artboard must be `position: relative` with carefully managed `overflow: visible` for the cards and `pointer-events` behavior for buttons. Fit media artboard to target reference x96..1078, y92..550 on a 1637x588 comparison viewport; scale proportionally at other sizes. Match concave corners using the vector, not simply layering opaque rectangular panels over a normal image.

Verify in browser with a screenshot at 1637x588 and 1440x900. Screenshot MUST clearly show the left and right irregular negative spaces. Run lint and typecheck. ONLY change hero media and any necessary styling; do not modify the cards, header, auth or backend. Report what matched / still differs, then STOP.
