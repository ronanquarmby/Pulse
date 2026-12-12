# Cursor stage 05 — Header, video controls, selector dots and thumbnails

Use these exact CROPS (not text interpretation):
- `references/02_HEADER_MENU_AND_LOGO.png`
- `references/07_THUMBNAIL_RAIL.png`
- `references/09_PLAYBACK_CONTROLS_AND_SIDE_DOTS.png`

1. Header: left hamburger in pale rounded pill, attached black pill with blue waveform and white PULSE text; centered nav Home(active pale blue pill), Create dropdown, Schedule, Analytics, Settings; right black Start Free Trial pill with white arrow and small Login icon/button. Match spacing, icon outline thickness, baselines and dimensions.
2. Video controls: one large dark translucent centre PLAY button, smaller dark circles with seek backward/forward icons, arranged horizontally over the media. Buttons must use real events; if no video file exists use an explicitly named preview state and don't fake playback.
3. Left dots: three vertically stacked round dots OUTSIDE the left of hero image; active blue centre, dark outlines. Not generic carousel arrows.
4. Thumbnail rail: three narrow stacked media thumbnails JUST TO THE RIGHT of hero, rounded corners; first selected with thin blue outline; clicking updates selected media index. Do not put thumbnails on the far right of page.
5. Two small pill-like carousel indicators BELOW media near center (see full reference).

Keep all work inside these components and corresponding layouts. Ensure keyboard controls and focus states. Screenshot at 1637x588 and 1440x900; run lint/typecheck; stop.
