# Design Specification

- Shared sidebar surface follows the existing `--page-bg` token in dark and light themes.
- Sidebar uses the supplied transparent police artwork as a standalone decorative image anchored to the bottom. It is not a background and does not intercept clicks.
- Image retains its natural 1338×1175 proportions. It scales to the available rail width and remaining stage height; it is hidden at viewport heights of 440px and below.
- Navigation renders before the art stage and remains fully visible. Desktop sidebar width remains 244px; mobile keeps its existing drawer sizing and interaction.
- Branding and global topbar retain the existing shared components and dimensions: 60px desktop and 56px compact. Main content scrolls independently on desktop.
- Dashboard hero, KPI cards, charts (including the protected pie chart), FIR records, page content, and business logic are outside this visual correction.
