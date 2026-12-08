# Eigen Event design system

The values live in [`src/styles/tokens.css`](src/styles/tokens.css). That file is the source of truth; this one says how to use it. If they disagree, the tokens win and this file gets fixed.

## Character

A calm organiser's tool: grey neutrals, charcoal actions, thin borders, plenty of space. Colour carries meaning (status, progress), never decoration.

## Colour

| Role | Token | Value |
|---|---|---|
| Primary action | `brand-600` (hover `brand-700`) | `#262a32` |
| Page background | `gray-50` | `#f9fafb` |
| Card background | white | `#ffffff` |
| Border | `gray-200` (inputs `gray-300`) | `#eaecf0` |
| Heading text | `gray-900` | `#101828` |
| Body text | `gray-600` | `#475467` |
| Muted text | `gray-500` | `#667085` |
| Error / success / warning | `error-*`, `success-*`, `warning-*` | status only |

**One exception: the dashboard journey.** Each of the seven stages has its own accent, defined once in `stepColors` in [`journey-steps.ts`](src/components/sections/dashboard/journey-steps.ts). Finished stages use it; unfinished ones are grey. Do not use these accents anywhere else.

## Type

Inter. Weights 400, 500 and 600.

| Class | Size / line height | Use |
|---|---|---|
| `text-display` | 48 / 56 | Marketing and public event hero |
| `text-h1` | 30 / 38 | Page title |
| `text-h2` | 24 / 32 | Section title |
| `text-h3` | 20 / 30 | Sub-section, lead paragraph |
| `text-md` | 16 / 24 | Body |
| `text-sm` | 14 / 20 | Labels, table cells, secondary text |
| `text-xs` | 12 / 18 | Captions, badges |

## Spacing, shape, depth

- Spacing follows the 4px scale. Page padding 32px (16px on mobile), section gap 32px, card padding 24px, form field gap 16 to 20px.
- Radius: `sm` 6px (badges), `md` 8px (inputs, buttons), `lg` 12px (cards), full (pills, avatars).
- Borders are 1px. Shadows are `xs`, `sm` or `lg` only.
- Focus ring: 4px `gray-100` plus 1px `gray-900`, set globally. Never remove it.

## Components

Use the ones in `src/vendor/untitledui/` (button, input, select, textarea, checkbox, badge, avatar, progress bar, card, table, empty state). Icons come from `@untitledui/icons`.

## Never

- Gradient buttons, gradient backgrounds or gradient text.
- Purple or any other accent outside the journey palette.
- Stock hero illustrations, decorative blobs, emoji as icons.
- A row of three identical feature cards as filler. Let the content decide the layout.
- New hex values, pixel sizes or font sizes written into components.

## Interaction

- Every screen has loading, empty and error states.
- Motion explains a change (progress, selection) and stops under `prefers-reduced-motion`.
- Every action reachable by mouse is reachable by keyboard.
- A control that does nothing is not shipped: wire it, disable it with a reason, or remove it.

## Known deviations

These break the rules above today. Fix them when you touch the file; do not copy them.

- `src/lib/og.tsx` uses a gradient background.
- `revenue-chart.tsx` writes hex values into the SVG.
- `public-event-page.tsx` uses `border-warning-200`, which is not a defined token.

Two places need literal hex values and are not deviations: the email template (mail clients) and the Three.js scene (WebGL).
