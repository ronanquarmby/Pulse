# Cursor stage 01 — Fix the page geometry, NOTHING ELSE

Visual references: `references/01_ACTUAL_HOMEPAGE_ONLY.png`, `references/12_NUMBERED_HOMEPAGE_MAP.png`.

Fix only the public homepage **outer composition**, responsive grid and spacing. Preserve existing functionality and other routes. Implement:
- Broad rounded near-white outer frame, subtle shadow and inset margins, not a full-bleed dashboard.
- Navigation along one compact horizontal row (header height around 75-85px in the ref scale).
- Main content horizontally across **left selector dots | large hero media | narrow 3-thumbnail rail | right information panel**.
- Large hero media takes most of the width. On reference at 1637px the bounding box is x96..1078, y92..550. Right info starts near x1278.
- Reserve absolute positioning contexts for the two floating lower-edge cards.
- Do not move the right panel above/below the media at desktop widths.
- Do not render the bottom dashboard mockups below the homepage.
- Normal desktop height: one viewport. On small/zoomed displays, preserve usability over aggressive overflow clipping.

Use CSS Grid or Flex with robust minmax sizing rather than magic absolute x/y values across the whole document. For comparison capture 1637x588 and 1440x900 screenshots. Do NOT attempt to design the mask, cards, menus or alter colours in this stage; placeholders may show reserved zones. Show changed file list and screenshots, then STOP.
