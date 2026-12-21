---
name: Finance Sandbox
colors:
  background: '#f6f4ee'
  on-background: '#10231b'
  surface: '#ffffff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f6f4ee'
  surface-container: '#f6f4ee'
  surface-container-high: '#e9e5d8'
  surface-container-highest: '#d8d4c8'
  on-surface: '#10231b'
  on-surface-variant: '#4a4a40'
  inverse-surface: '#10231b'
  inverse-on-surface: '#f6f4ee'
  outline: '#10231b'
  outline-variant: '#d8d4c8'
  surface-tint: '#2e9b7a'
  primary: '#10231b'
  on-primary: '#ffffff'
  primary-container: '#2e9b7a'
  on-primary-container: '#ffffff'
  inverse-primary: '#f6f4ee'
  secondary: '#2e9b7a'
  on-secondary: '#ffffff'
  secondary-container: '#2e9b7a'
  on-secondary-container: '#ffffff'
  tertiary: '#e86f3a'
  on-tertiary: '#ffffff'
  tertiary-container: '#e86f3a'
  on-tertiary-container: '#ffffff'
  error: '#e86f3a'
  on-error: '#ffffff'
  error-container: '#e86f3a'
  on-error-container: '#ffffff'
  primary-fixed: '#d8f0e4'
  primary-fixed-dim: '#b3d8c9'
  on-primary-fixed: '#10231b'
  on-primary-fixed-variant: '#1a5a46'
  secondary-fixed: '#d8f0e4'
  secondary-fixed-dim: '#b3d8c9'
  on-secondary-fixed: '#10231b'
  on-secondary-fixed-variant: '#1a5a46'
  tertiary-fixed: '#fbe3d0'
  tertiary-fixed-dim: '#f8c9a8'
  on-tertiary-fixed: '#10231b'
  on-tertiary-fixed-variant: '#9a4a1d'
  surface-variant: '#e9e5d8'
typography:
  display-lg:
    fontFamily: 'Noto Sans'
    fontSize: 40px
    fontWeight: '800'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: 'Noto Sans'
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
  body-base:
    fontFamily: 'Noto Sans'
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: '0'
  body-bold:
    fontFamily: 'Noto Sans'
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: '0'
  label-caps:
    fontFamily: 'Noto Sans'
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.15em
  stat-lg:
    fontFamily: 'Noto Sans'
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.01em
rounded:
  sm: 0.5rem
  DEFAULT: 1rem
  md: 1.5rem
  lg: 2rem
  xl: 2.5rem
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  gutter: 16px
  margin-mobile: 16px
  margin-desktop: 32px
---

# Design System: Finance Sandbox

## 1. Visual Theme & Atmosphere

Finance Sandbox is a mobile-first Indian (₹) personal finance literacy prototype. The mood is calm, grounded, and trustworthy — never gamified or flashy. It uses a warm, desaturated sand canvas (`#f6f4ee`) paired with deep ink (`#10231b`) text, evoking paper and ledger rather than a trading dashboard. Accents are reserved and purposeful: mint (`#2e9b7a`) for primary actions and positive progress, signal (`#e86f3a`) sparingly for warnings and debt/debt-health states. Rounded containers, soft card shadows, and generous whitespace keep the interface approachable for users learning money decisions by simulation, not quizzes.

Typography leans on **Noto Sans** with bundled Indic scripts (Devanagari, Tamil) so the four supported languages (`en-IN`, `hi-IN`, `mr-IN`, `ta-IN`) render natively without font substitution. Display and stat text use tight tracking and heavier weights for strength; labels use wide tracking for scannability.

## 2. Color Palette & Roles

### Primary Foundation
- **background / surface-container-low** — Sand `#f6f4ee`. Page and app canvas; the default background behind everything.
- **surface** — White `#ffffff`. Cards, modals, drawers, and raised containers that float above the sand canvas.
- **on-background / on-surface** — Ink `#10231b`. Primary text and key data on light surfaces.
- **on-surface-variant** — `#4a4a40`. Secondary and tertiary text, captions, helper copy.

### Accent & Interactive
- **primary** — Ink `#10231b`. Primary headings, labels, and dominant text.
- **on-primary** — White `#ffffff`. Text on primary-filled elements.
- **primary-container** — Mint `#2e9b7a`. Primary CTAs and filled interactive states.
- **on-primary-container** — White `#ffffff`. Text on mint-filled buttons.
- **secondary** — Mint `#2e9b7a`. Secondary actions, progress rings, positive indicators.
- **on-secondary** — White `#ffffff`.
- **tertiary** — Signal `#e86f3a`. Warnings, debt-health highlights, and attention-grabbing accents.
- **on-tertiary** — White `#ffffff`.

### Functional States
- **error / error-container** — Signal `#e86f3a`. Used for error states and loss outcomes in crash/micro-sim contexts.
- **surface-tint** — Mint `#2e9b7a`. Subtle tinted backgrounds (`bg-mint/10`, `bg-mint/30`) for info panels and privacy summaries.
- **outline / outline-variant** — Ink at low opacity (`border-ink/15`) and `#d8d4c8`. Hairline borders between surfaces and form fields.

## 3. Typography Rules

### Hierarchy & Weights
- **display-lg** — Noto Sans, 40px / 800, tight tracking (-0.02em). Hero headings and large section titles.
- **headline-md** — Noto Sans, 24px / 700, slightly tight (-0.01em). Section headings (e.g. "WealthScore", "Today's nudge").
- **body-base** — Noto Sans, 16px / 400, relaxed line-height (24px). Body copy and paragraph text.
- **body-bold** — Noto Sans, 16px / 600. Emphasized inline text and strong labels.
- **label-caps** — Noto Sans, 12px / 700, wide tracking (0.15em). Uppercase section labels and metadata.
- **stat-lg** — Noto Sans, 32px / 700. Large numeric readouts such as the WealthScore.

### Spacing Principles
- Letter-spacing is tight on display/stat styles to convey strength, wide on labels for scannability, and neutral on body.
- Line-height is generous (1.5×) for body readability and tighter for display text.

## 4. Component Stylings

### Buttons
- Primary buttons: solid primary-container (mint `#2e9b7a`) fill with white text, `rounded-full` or `rounded-xl`, minimum comfortable touch height, subtle hover darkening.
- Secondary/ghost buttons: white or sand fill with ink text and a hairline `border-ink/15`, ink/75 text that deepens on hover.
- All buttons use font-semibold or font-bold text, and focus-visible rings in mint (`focus-visible:ring-mint`).

### Cards & Containers
- Cards: white surface, `rounded-xl` (1.5rem) to `rounded-2xl` (2rem), `shadow-card` (`0 6px 24px rgba(16,35,27,0.08)`), `border border-ink/10` where a hairline edge is needed.
- Hero sections: `rounded-3xl` (2.5rem), ink background with white text, soft mint/signal gradient blurs as decorative depth.
- Pills/chips: `rounded-full`, small (text-xs to text-sm), ink or mint fill.

### Navigation
- Top header: sticky, sand background with subtle backdrop blur and `border-b border-ink/10`.
- Bottom/mobile mode nav: horizontal scrollable row of `rounded-full` pills; active state is ink-filled with white text, inactive is white with ink/75 text.
- Desktop sidebar: sticky vertical list of full-width `rounded-xl` buttons; active state ink-filled, inactive white with hover lift.
- Language selector and clear-data action live in a sidebar card with `border border-ink/15`.

### Inputs & Forms
- Selects and text inputs: `rounded-lg`, `border border-ink/15`, white background, ink text, `focus:border-mint focus:ring-2 focus:ring-mint/25`.
- Labels sit above fields, always visible.

### Domain-Specific Components
- **WealthScore ring:** `rounded-full` conic-gradient progress ring (mint → ink/10), large `stat-lg` score at center, band label beneath.
- **Pillar bars:** horizontal `h-2` tracks (`bg-ink/10`) with mint/amber/signal fills by score tier (>=70 mint, >=40 amber, else signal).
- **Sim result chips:** `rounded-full` small chips showing challenge name and score in mint.
- **Drawer panels:** white surface, `shadow-card`, `rounded-xl`, with escape/dismiss behavior.

## 5. Layout Principles

### Grid & Structure
- Max content width `max-w-6xl` (1136px), centered with `mx-auto`.
- Page padding `px-4` (16px) on mobile, `sm:px-8` (32px) above the small breakpoint.
- Two-column `lg:grid-cols-2` and three-column `xl:grid-cols-3` grids for mode cards and metric rows.
- Tailwind default breakpoints: `sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px.

### Whitespace Strategy
- Base spacing unit 4px (Tailwind default); section gaps `gap-6` (24px) to `gap-5` (20px); internal card padding `p-5` (20px) to `p-7` (28px).
- Edge padding keeps content off screen edges on mobile (minimum 320px width supported).

### Alignment & Visual Balance
- Heroes are max-w-xl bounded, left-aligned for readability.
- Data uses `tabular-nums` for stable numeric columns; metric cards use stacked label/value pairs.
- Visual weight concentrates in the ink hero and ink primary actions; sand and mint provide breathable negative space.

### Responsive Behavior & Touch
- Mobile-first: bottom pill nav on small screens, desktop sidebar above `lg`.
- Touch targets are generously sized (buttons ≥ ~44px equivalent height, pills ≥ 40px).
- Grids collapse from 3 columns (xl) to 2 (lg) to 1 (below lg).

## 6. Design System Notes for Stitch Generation

### Language to Use
- Calm, grounded, educational. Avoid trading-app hype; speak in ledger/paper terms.
- Reference "₹" and Indian finance contexts (emergency fund, SIP, insurance cover) where domain copy appears.

### Color References
- Ink `#10231b` — primary text / surfaces
- Mint `#2e9b7a` — primary actions, progress, positive
- Signal `#e86f3a` — warnings, debt, loss
- Sand `#f6f4ee` — canvas background
- White `#ffffff` — cards, raised surfaces

### Component Prompts
- "A mobile-first personal finance app screen with a sand `#f6f4ee` background, ink `#10231b` typography, Noto Sans font, white rounded cards with soft shadows, mint `#2e9b7a` primary buttons, and signal `#e86f3a` accent chips."
- "A WealthScore header card: white surface, rounded-xl, ink text, a circular conic-gradient progress ring in mint showing a score out of 100, with pillar metadata below."

### Incremental Iteration
- Start from the shell (header + nav + drawer) then layer feature screens (Home, Time Travel, Micro-Sims, Crash, Mentor, Schemes, Leaderboard, Privacy Inspector).
- Keep every generated component presentational: typed props/callbacks only, no fetch, localStorage, engine, or router imports.
- Verify Indic-script rendering (Devanagari/Tamil) on language-switch screens.