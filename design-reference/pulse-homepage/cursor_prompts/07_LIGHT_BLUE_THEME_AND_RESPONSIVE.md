# Cursor stage 07 — Global light-blue theme migration and responsive refinements

References: `README_START_HERE.md`, `references/01_ACTUAL_HOMEPAGE_ONLY.png`, `references/10_BOTTOM_DASHBOARD_EXAMPLES_STYLE_ONLY.png`, `references/11_DESIGN_COMPONENTS_STYLE_ONLY.png`.

Do NOT redesign. Replace ONLY pink/purple accent tokens in the homepage and existing dashboard components with approved blue scale:
- primary `#70C9F8`;
- dark/hover `#398FD1`;
- soft `#DDF4FF`;
- pale `#EDF8FF`;
- background `#FAFCFE`;
- ink `#17191E`;
- dark dashboard sidebar `#191A21`.

Keep semantic green/red statuses. Blue-on-white may not be accessible as small text; use darker blue `#1665A3` or ink for text where required while maintaining pale-blue decorative surfaces. Keep original black logo pill and dark media buttons.

Responsive: desktop 1280+, tablet 768-1279, mobile <768. No unwanted homepage page scroll at standard desktop sizes, but safe scroll fallback on short/zoomed/mobile for accessibility. Do not hide CTA or required login controls to satisfy a no-scroll rule. Preserve media cutout on desktop; implement considered narrow-screen fallback without unintentional overlap.

At this stage, visual references remain pink as source art; ONLY colour should differ in implementation. Capture 1637x588, 1440x900, 1280x720, 390x844, 375x667. Review desktop/mobile and STOP.
