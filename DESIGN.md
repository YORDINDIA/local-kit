# Design direction

<!-- impeccable:design-schema 1 -->

## Product surface

Operate. The first screen is a working toolbox, not a marketing page. Home carries a universal drop, a short hero, and a compact map of tools.

## Visual world

A calm workshop for browser tools. Warm paper frame `#E8E6E1`, card `#FCFBF8`, inset `#EFEBE3`, ink `#1D1C1A`, signal orange `#FF5A1F`, local-status cyan `#2E8F96`, success `#23885A`. Translucent ink hairlines, warm brown shadows, one italic accent word per heading, tabular numerals for metadata. Dark theme uses `#121110` frame and `#1C1B19` card.

Typography: self-hosted variable display serif (Fraunces), humanist sans (DM Sans), and monospace (JetBrains Mono). No CDN. Four roles only: display serif, UI sans, mono metadata, dotted cover label.

## Composition

- 72px sticky rail on desktop; bottom tab bar below 900px.
- 52px top bar with wordmark, slanted breadcrumb separators, search pill, language, Local badge, theme toggle.
- Home: header strip, hero, universal drop, stats, category chips, quick actions, recent files, your tools, most used, browse map, category showcases, privacy band, footer.
- Category pages: header, Featured cards, Popular links, filterable directory with sort and input-kind chips.
- Tool pages: breadcrumb, options panel, live preview, output, copy/export, progress and cancel; below it honest how-to and FAQ copy.
- Tinted folder-style category cards with original Agnes AI artwork.

## Signature move

The local status mark is a small cyan pulse that fires once when a tool becomes ready. It is a state indicator, not decoration.

## Interaction

Standard buttons, inputs, tabs, tables, and dialogs. Command palette (`Cmd/Ctrl+K`), `/` to search, `Cmd/Ctrl+O` open, `Cmd/Ctrl+V` paste, `Shift+?` shortcuts, Escape to dismiss. Visible focus, keyboard navigation, reduced motion, readable sizes, WCAG AA contrast, honest empty/loading/success/error states. Hover lift 2px, press step, folder tilt on card hover. No scroll reveals, tilt, or carousels.

## Brand commitments

Original brand `local.kit`. Do not copy Jellykit or insideout branding, copy, or artwork. Feature parity and design craft only.
