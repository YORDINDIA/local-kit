# insideout.sh UI/UX research report (design reference, source data)

Use for craft level and interaction patterns only. Do not copy branding, artwork, or copy text. Original brand is `local.kit`.

## Visual tokens (light / dark)

frame `#E8E6E1` / `#121110`; card `#FCFBF8` / `#1C1B19`; card-2 `#F5F3EE` / `#242320`; inset `#EFEBE3` / `#2A2825`; ink `#1D1C1A` / `#EEEBE4`; ink-2 `#5E5B55` / `#AFAAA0`; ink-3 `#97938B` / `#78736A`; rule `rgba(29,28,26,.10)` / `rgba(238,235,228,.09)`; rule-2 `.16`; accent `#FF5A1F` constant; accent-ink `#C2410C` / `#FF8A5B`; success `#23885A` / `#4CC08A`; success-bg `.08` / `.10`; danger `#D23F2A` / `#F07563`; info `#2F6BD8` / `#7EA6F0`; dark `#1D1C1A` / `#EEEBE4`; on-dark `#FCFBF8` / `#1D1C1A`. Radii: card 22px, box 14px, pill 999px, key 7px. Ease `cubic-bezier(.2,.8,.2,1)`, enter `cubic-bezier(.23,1,.32,1)`. Shadows light: `0 1px 1px rgba(60,48,30,.06), 0 2px 4px rgba(60,48,30,.06)` and a larger `0 1px 2px … 0 12px 24px …`; dark uses black. Translucent ink hairlines, never solid gray. Tinted cards keep light tint + dark text in both themes.

Fonts: `--sans` Satoshi 400/500/700; `--serif` Fraunces variable optical size (weights ~340/380/500, opsz 144 display, 72 tile, 36 wordmark); `--mono` JetBrains Mono Variable with tabular nums; `--dot` Doto 800 for uppercase cover labels. Self-host equivalents with @fontsource-variable; no CDN at runtime.

Type scale: body `15.5px/1.6` study, `18px/1.48` home; h1 `clamp(32px,4.2vw,48px)/1.05`; display `clamp(40px,5vw,64px)/1`; h2 `clamp(26px,3vw,34px)/1.1`; section title `500 20px/1.2`; tile title `380 23px/1.12` serif; lede `17px/1.55` max 62ch; prose `17.5px/1.72`; micro labels mono uppercase, `.08em–.14em` tracking. One italic accent word per heading using `<i>`, never tracked uppercase prose. Sentence case, no hype, no exclamation marks.

Spacing: 4/8/12/16/20/24/28/32/36/44/52/56/64; shell gap 16; content grids 16 or 24; home section rhythm 120; card padding 32/36 or 20; reading column 880; dashboard 1240; module 1040/640.

## Layout

Shell `grid-template-columns: 72px 1fr; gap 0 16px; padding 16px 16px 16px 12px; min-height 100dvh`. Rail sticky, 16px top, height `100dvh - 32px`, items 66×60, radius 16, icon 20, label 12/1, weight 500. Active rail item card surface + lift-1; hover color-mix card 55%. Transition `.16s var(--ease)`.

Top bar 52px, gap 12: wordmark Fraunces 21/1 with mark sized in em, slanted 1.5×22 separator rotated 18deg; breadcrumb 15px with slanted separators; search pill width `min(420px,40vw)` height 42 radius 999 with `⌘K` keycap; round 42 icon buttons. Focus `outline: 2px solid accent; offset 2px`.

Curriculum: header flex with h1 `Learn`, lede, dark CTA. Sections with title 30px, description 15px secondary, tile grid `repeat(3,minmax(0,1fr))`, 16 gap.

Tile: flex gap 22, padding 20, radius 20, tinted `--tint`, inset hairline, hover translateY(-3px) + lift-2. Folder 96px wide aspect 240/300 with tab and face, face rotates `perspective(800px) rotateY(-6deg)` on card hover. Body: kicker `Module 01`, serif title with one `<i>` word, one-line description, footer status + optional 4px progress bar. Pro chip pill with lock.

Lesson row: grid 52px / 1fr / auto, gap 16, padding 16 12, radius 12, hover card-2, hairline separators; number mono 14, title 16, blurb 14, tag, chevron.

Lesson page: head card max 1060; body padding 52 / clamp(24px,5vw,64px); reading column 880; parts with italic final word; visual "workbench" objects (index cards, graph paper, worksheets, callouts); dark code block with header and Copy; next-lesson tinted card with folder art.

## Interaction

- Command palette: `Cmd/Ctrl+K` toggles; `/` opens when not typing; ↑↓ wrap with scroll nearest; Enter opens; Esc closes; backdrop closes; token search all words, title-word matches first, max 40; empty `Nothing matches that yet.`; fade-in only, no slide.
- Same-page nav uses smooth scroll unless reduced motion.
- Theme toggle persists key `insideout-study-theme`; dark default at ≤900px; sets theme-color.
- Native `<details>` for FAQ and step frames; chevron rotates 45deg → -135deg.
- Sections popover desktop dropdown, phone bottom sheet; `aria-expanded`; outside click and Esc close, focus returns.
- Quiz one-click answer, right/wrong fills and immediate verdict; keyboard accessible.
- Step widget: dots, prev/next with disabled limits, Show all / One at a time, arrow keys when focused.
- Progress stored client-side: `In progress`, `Done`, 4px bar min 4%, 6px track bars `.6s`, 30px streak circles.
- Breakpoints 1320 (folder 42), 1180 (3→2 cols), 900 (rail→bottom tab bar 64px, search→icon, settings top), 700 (1 col, tile padding 16, folder 76), 620 (dashboard type 54, sticky track switch, Sections round key), 374 (34px icon buttons). Reduced motion disables animations and smooth scroll.

## Copy patterns

Headings: `Learn`, `Know what to learn next`, `Build it yourself`, `Practice that sticks`, `Get your pass.`, `Where you stand`, `Against the clock`. Microcopy: `Start here`, `Not started`, `In progress`, `Done`, `Coming soon`, `Up next`, `One at a time`, `Show all`, `Copy`, `Nothing matches that yet.`, `Spotted a mistake? Tell us.` CTAs are short verbs: `Start`, `Open`, `Copy`, `Export`, `Download`. No `Learn more`.

## Distinctive craft details to emulate with our own art

Hand-drawn folder-cover SVG art per category; subtle 4px dot grain on illustration plates; graph-paper 22px dot grid on reading surfaces; orange pulse in cover art; pinwheel-style mark; slanted separators; warm brown shadows; light-ink tinted islands in dark mode; dashed connector lines; no gradient on study cards; no scroll-linked motion.

## Component priority

Set tokens/themes first; shell and top bar second; tiled cards and folder covers third; command palette and directory rows fourth; workspace and tool components fifth; responsive sixth; motion last. Durations: 0.16s hover, 0.2s entrance, 0.26s folder tilt, 0.6s progress.
