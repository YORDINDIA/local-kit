# Design direction

<!-- impeccable:design-schema 1 -->

## Product surface

Operate. The first screen is a working toolbox, not a marketing page. Home carries a large hero (minimum height 60vh), a universal drop card, and a compact map of tools. The drop card stays above the fold at 1440x900 and 390x844.

## Visual world

A calm workshop for browser tools. Warm paper frame `#E8E6E1`, card `#FCFBF8`, inset `#EFEBE3`, ink `#1D1C1A`, signal orange `#FF5A1F`, local-status cyan `#2E8F96`, success `#23885A`. Translucent ink hairlines, warm brown shadows, one italic accent word per heading, tabular numerals for metadata. Dark theme uses `#121110` frame and `#1C1B19` card.

Typography: self-hosted variable display serif (Fraunces), humanist sans (DM Sans), and monospace (JetBrains Mono). No CDN. Four roles only: display serif, UI sans, mono metadata, dotted cover label. For zh, ja, hi, and ar, system fonts render the script, and DM Sans covers Latin text. No font downloads.

State colors:

- Focus: `--focus` is `#a5360b` in light and `#ff8a5b` in dark. Use it for focus rings and focused field borders.
- Field borders: `--field-line` is `#7f7a71` in light and `#827d74` in dark. Hover uses `--field-line-hover`: `#625e57` in light and `#9a958c` in dark. Controls use the field-line token and meet 3:1 on every surface. Cards and tiles use the decorative `--rule` hairline.
- Warnings: `--warning` is `#b45309` in light and `#fbbf24` in dark. Warning text uses `--warning-ink`: `#92400e` in light and `#fbbf24` in dark. Warning tint uses `--warning-soft`.
- `--rule` and `--rule-2` are decorative only. Do not use them for field borders or focus.

## Composition

- 72px sticky rail on desktop; bottom tab bar below 900px.
- Four breakpoints: 1180 px (grid column counts), 900 px (rail hides, grids collapse), 720 px (compact top bar and drawer), 620 px (one-column phone layout).
- 52px top bar with wordmark, slanted breadcrumb separators, search pill, language, Local badge, theme toggle.
- Home: header strip, hero, universal drop, stats, category chips, quick actions, recent files, your tools, most used, browse map, category showcases, privacy band, footer.
- Category pages: header, Featured cards, Popular links, filterable directory with sort and input-kind chips.
- Tool pages: breadcrumb, options panel, live preview, output, copy/export, progress and cancel; below it honest how-to and FAQ copy.
- Tinted folder-style category cards with original Agnes AI artwork.

## Signature move

The local status mark is a small cyan pulse that fires once when a tool becomes ready. It is a state indicator, not decoration.

## Interaction

Standard buttons, inputs, tabs, tables, and dialogs. Command palette (`Cmd/Ctrl+K`), `/` to search, `Cmd/Ctrl+O` open, `Cmd/Ctrl+V` paste, `Shift+?` shortcuts, Escape to dismiss. Visible focus, keyboard navigation, reduced motion, readable sizes, WCAG AA contrast, honest empty/loading/success/error states. Hover lift 2px, press step, folder tilt on card hover (CSS, folder face only). No scroll reveals, pointer-driven tilt, or carousels.

Reduced motion: when the OS sets `prefers-reduced-motion: reduce`, hover, press, and enter transforms stop. Color and opacity changes stay. The ready mark shows still, with no ring. The progress bar stays visible and does not move. Motion follows the OS setting only. There is no in-app toggle.

Direction: layouts use logical properties. `--dir` is 1 in LTR and -1 in RTL, and offsets multiply by it. Directional icons, such as arrows and chevrons, carry the `icon-flip` class and mirror in RTL.

## Brand commitments

Original brand `local.kit`. Do not copy Jellykit or insideout branding, copy, or artwork. Feature parity and design craft only.
