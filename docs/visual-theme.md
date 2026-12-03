---
title: Visual theme
---

# Visual theme

> **Last verified:** 2026-12-03 against commit `e358687`.

The client is rendered with **MUI 9** wearing the shadcn dark theme (direction A): primary is
the light neutral, so the primary button is white with dark text, and colour lives only where
it carries data — the vote histogram, role chips and semantic states. Elevation and ripple are
native MUI; the palette, shape and typography are themed.

Everything is authored in one place: `apps/client/src/theme/theme.ts`, through
`createAppTheme(mode)`. There are no CSS files, no CSS Modules and no `styled()` wrappers;
Emotion is the one CSS-in-JS engine and it is reached only through `createTheme`.

## Palette

### Dark (default)

| Token              | Value                               | Used by                                      |
| ------------------ | ----------------------------------- | -------------------------------------------- |
| background         | `#09090b`                           | page shell                                   |
| card / popover     | `#18181b`                           | cards, dialogs, menus                        |
| **primary**        | **`#fafafa`**                       | primary button, selected card, tab indicator |
| primary-foreground | `#18181b`                           | text on the primary surface                  |
| secondary          | `#27272a`                           | chips, outlined buttons, switch track        |
| foreground         | `#fafafa`                           | body text                                    |
| muted-foreground   | `#a1a1aa`                           | descriptions, placeholders                   |
| border             | `rgba(250,250,250,0.10)`            | card and divider lines                       |
| input              | `#6b6b6b`                           | control borders (see the contrast note)      |
| ring               | `#71717a`                           | keyboard focus ring on every control         |
| destructive        | `#f87171`                           | errors, destructive actions                  |
| success / warning  | `#4ade80` / `#facc15`               | semantic states                              |
| chart-1…5          | blue / green / amber / purple / red | histogram bars, role chips                   |

### Light (mirror)

background `#fafafa`, card `#ffffff`, primary `#18181b` with light foreground, secondary
`#f4f4f5`, foreground `#18181b`, muted-foreground `#6b6b6b`, border `rgba(9,9,11,0.10)`,
input `#8c8c8c`, ring `#71717a`, destructive `#b91c1c`, success `#15803d`, warning `#b45309`.

## Two stock values that fail WCAG, and must not be restored

- The shadcn dark input border (`rgba(250,250,250,0.15)`) composites to **1.56:1** on the card.
  The theme uses `#6b6b6b`, which measures **3.32:1**.
- The shadcn light focus ring (`#a1a1aa`) measures **2.58:1** on white. The theme uses
  `#71717a`, which measures **4.88:1** on white and **3.54:1** on the dark card.

The rest of the contract is measured and pinned: the primary label is `#fafafa`/`#18181b`
(15.25:1 on the dark card), muted text is 6.91:1, and the switch pairs read 16.97:1 on and
5.81:1 off.

## Shape, type and overrides

- Radius 8, Inter (`@fontsource-variable/inter`), button labels sentence-case at weight 500.
- Type runs one step below MUI's stock scale because the interface is dense: body 14px,
  secondary text and buttons 13px, headings 17px (`h6`), 20px (`h5`) and 26px (`h4`). The
  components read every size from `theme.typography`, so the scale is the one place to
  change it.
- Cards and raised surfaces: 1px border plus a quiet shadow (`0 1px 3px rgba(0,0,0,0.4)`) and
  the 2% top-light gradient on `Paper`.
- Keyboard focus paints one ring everywhere: `outline: 2px solid #71717a`, offset 2px. MUI
  draws no button focus ring on its own, so `MuiCssBaseline` carries the rule; the
  `!important` there is required because `ButtonBase` declares `outline: 0` on `:focus`.
  On form controls the ring sits on the visible box, not on the raw input: the
  `MuiOutlinedInput` wrapper and the switch track. MUI keeps an inner input, and outlining
  that draws a second box through a floating label and a rectangle wider than the switch.
  Material's persistent focus ripple is disabled (`disableFocusRipple` on buttons, icon
  buttons and tabs) because on a full-width action its disc leaves the ends bare; clicking
  still ripples.
- Every button derives from `AppButton` (`components/app-button/app-button.tsx`), which
  pins one 36px height for the whole app; ESLint rejects raw `@mui/material/Button` imports
  outside it. The label is pinned to one line for the same reason: a wrapped label needs more
  room than the fixed height has and spills out of the border. A container too narrow for the
  label yields the width instead — an alert's action button drops onto its own row
  (`MuiAlert`) rather than being squeezed.
- **On a phone, an action that owns its row fills that row** (below the `sm` breakpoint, 600px).
  The opt-in is `fullWidthOnMobile` on `AppButton`; dialog footers stack their buttons full
  width through `MuiDialogActions`, and an alert action stretches its row on the same
  breakpoint. Inline controls — deck cards, chips, the avatar and colour pickers, toolbar icon
  buttons, the navbar language switch — keep their label-sized target, which is why the rule is
  opt-in rather than global.
- Component overrides live in `createTheme` (`MuiButton` variants, `MuiAlert`, `MuiDialogActions`,
  `MuiCard`, `MuiChip`, `MuiSwitch`, `MuiTabs`, `MuiLinearProgress`, `MuiOutlinedInput`,
  `MuiPaper`), each with a comment at the config site.

## How the theme is verified

- `apps/client/src/theme/theme.test.ts` pins every palette pair (text, ring, borders, chips,
  switch, chart ramp) for both schemes.
- `apps/e2e/tests/design-tokens.spec.ts` measures what the browser paints: keyboard focus on an
  input, a tab and the spectator switch, plus the primary label contrast, in both schemes. It
  waits 300 ms after focusing — MUI settles its focus-visible class and transitions late, and
  reading mid-transition reports a false value.
- `apps/e2e/tests/overlap-axe.spec.ts` keeps zero axe violations across four viewports, two
  schemes and three states.

Changing a colour means changing it in `theme.ts` and keeping all three gates green; a
component that needs a different colour reads it from the theme with `useTheme()`, never from a
literal.
