# Cursor stage 03 — Lower-left white sculpted headline card

Use `references/05_LEFT_FLOATING_HEADLINE_CARD.png` AND `references/03_ALL_HERO_MEDIA_AND_NOTCHES.png`.

Create a reusable HTML card layered into the **lower-left MEDIA NOTCH**, approximately reference x48..533, y454..558. It is NOT a generic rectangle: it has rounded corners and stepped/sculpted/wavy upper boundary that meets the image seamlessly. Its white surface is continuous with the near-white page. Use CSS border radii, custom SVG mask/path if needed; do NOT bake words into a PNG.

Text hierarchy EXACT:
`YOUR FACEBOOK CONTENT HUB` (compact uppercase, bold, dark)
`CREATE. SCHEDULE. GROW.` (large bold display, CREATE dark, SCHEDULE and GROW pale/light blue)

Keep relative spacing, baseline, typography, generous card padding, shadow and approximate size from crop. Render as accessible semantic HTML text. It should visibly nest into lower-left media cutout without covering the primary image controls. At 1637x588 compare screenshot side-by-side with reference. Only edit this component and its local layout. Run tests then STOP.
