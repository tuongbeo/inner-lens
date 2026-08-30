# Inner Lens site design system

This document records the design system that is implemented in the public site.
The source of truth is `web/src/styles/globals.css`; component behavior lives in
`web/src/components/ui/`, route metadata in `web/src/lib/metadata.ts`, and brand
provenance in `web/public/brand/provenance/`.

## Semantic color tokens

| Token | Value | Intended use |
| --- | --- | --- |
| `--background` / `--popover` | `#FFFFFF` | Page and popover surfaces |
| `--foreground` / `--card-foreground` / `--popover-foreground` | `#0B132B` | Normal text on light surfaces |
| `--card` | `#F8FAFC` | Card surface |
| `--primary` | `#0B132B` | Primary controls and dark emphasis |
| `--primary-foreground` | `#FFFFFF` | Text on primary controls |
| `--secondary` | `#EEF2FF` | Secondary surface and controls |
| `--secondary-foreground` | `#0B132B` | Text on secondary surfaces |
| `--muted` | `#F1F5F9` | Muted surface |
| `--muted-foreground` | `#475569` | Muted text |
| `--accent` / `--ring` | `#2563EB` | Interactive accent and focus ring |
| `--accent-foreground` | `#FFFFFF` | Text on the accent color |
| `--border` / `--input` | `#CBD5E1` | Borders and input outlines |
| `--destructive` | `#B91C1C` | Destructive state |
| `--destructive-foreground` | `#FFFFFF` | Text on destructive controls |
| `--editorial-accent` | `var(--brand-teal)` | Decorative editorial accent only |

The approved brand palette is Deep Navy `#0B132B`, Blue `#2563EB`, Purple
`#7C3AED`, Teal `#14B8A6`, Gold `#D4AF37`, and White `#FFFFFF`. Teal and Gold
must not be used for normal text or interactive-state text on white. Use the
semantic foreground, muted-foreground, primary, accent, and paired foreground
tokens instead so normal text and controls continue to meet WCAG 2.2 AA.

## Spacing, radius, and layout

The named spacing scale in `web/src/styles/globals.css` is:

| Token | Value | Pixels at a 16 px root |
| --- | ---: | ---: |
| `--space-1` | `0.25rem` | 4 px |
| `--space-2` | `0.5rem` | 8 px |
| `--space-3` | `0.75rem` | 12 px |
| `--space-4` | `1rem` | 16 px |
| `--space-6` | `1.5rem` | 24 px |
| `--space-8` | `2rem` | 32 px |
| `--space-12` | `3rem` | 48 px |
| `--space-16` | `4rem` | 64 px |
| `--space-24` | `6rem` | 96 px |
| `--space-32` | `8rem` | 128 px |

The base radius is `0.75rem`; the theme derives small, medium, large, and
extra-large radii from it. `.site-container` is capped at `72rem` and uses
responsive horizontal padding of `1.25rem`, `2rem`, then `3rem`.
`.section-block` uses vertical padding of `4rem`, `6rem`, then `8rem`.
`.reading-measure` limits prose to `68ch`.

The site is mobile-first. It uses Tailwind's implemented `sm`, `md`, and `lg`
breakpoints: `40rem` (640 px), `48rem` (768 px), and `64rem` (1024 px).
Navigation switches from the Sheet menu to desktop navigation at `md`; major
three-column layouts start at `lg`.

## Typography and motion

- Body and interface text use locally hosted `Inter Variable`, with system
  sans-serif fallbacks.
- `h1`, `h2`, `h3`, and `.display-heading` use locally hosted
  `Source Serif 4 Variable`, with Georgia and generic serif fallbacks.
- Both Vietnamese and Latin font subsets use `font-display: optional`, so fonts
  never delay first paint.
- `.display-heading` uses a responsive `clamp(2.75rem, 7vw, 5.5rem)`, line height
  `1.12`, and tight tracking. `.eyebrow` uses 12 px uppercase semibold text with
  `0.16em` tracking and the accessible Blue accent.
- Focus-visible elements receive a 3 px Blue ring with a 3 px offset. The base
  reduced-motion rule removes smooth scrolling and reduces animation and
  transition durations when the user requests reduced motion.

## shadcn-based primitive inventory

Only these locally owned primitives are in scope for this release:

| Primitive | Source | Supported use |
| --- | --- | --- |
| `Button` | `web/src/components/ui/button.tsx` | Default, destructive, outline, secondary, ghost, and link variants; default, small, large, and icon sizes; `asChild` composition |
| `Card` | `web/src/components/ui/card.tsx` | Card, header, title, description, action, content, and footer structure |
| `Sheet` | `web/src/components/ui/sheet.tsx` | Radix Dialog-based top/right/bottom/left panels; used for accessible mobile navigation |
| `Separator` | `web/src/components/ui/separator.tsx` | Decorative or semantic horizontal/vertical separation |
| `Badge` | `web/src/components/ui/badge.tsx` | Default, secondary, destructive, and outline labels |

Do not add another shadcn primitive without updating this inventory and its
tests. Shared class merging is implemented in `web/src/lib/cn.ts`.

## Logo and asset mapping

Approved master files are immutable and checksum-backed in
`web/public/brand/provenance/ASSET-MAP.md`.

| Surface | Public asset | Rule |
| --- | --- | --- |
| Header on white | `/brand/master/inner-lens-horizontal-no-tagline.svg` | Primary horizontal lockup; current display width 180 px |
| Footer on white | `/brand/master/inner-lens-horizontal-no-tagline.svg` | Current display width 144 px; use icon-only below about 120 px |
| Compact/mobile mark | `/brand/master/inner-lens-icon-color.svg` | Preferred icon-only color mark for compact digital surfaces |
| Monochrome light surface | `/brand/master/inner-lens-icon-primary.svg` | Deep Navy primary mark |
| Dark surface | `/brand/master/inner-lens-icon-reverse.svg` | White reverse mark on Deep Navy |
| Browser favicon | `/favicon.ico`, `/favicon.svg`, `/favicon-32x32.png` | Use dedicated exports; never downscale a full lockup |
| Apple touch icon | `/apple-touch-icon.png` | Dedicated approved export |
| PWA icons | `/icon-192.png`, `/icon-512.png`, `/maskable-192.png`, `/maskable-512.png` | Referenced by `/site.webmanifest` |

Do not stretch, rotate, outline, shadow, bevel, recolor individual segments, or
reintroduce a dot into the mark. Keep generated derivatives outside
`web/public/brand/master/` and document their provenance.

## Locale-specific social images

`web/src/lib/metadata.ts` is authoritative for locale selection:

- Every Vietnamese route uses `/open-graph-vi-1200x630.png`, the approved v2
  Vietnamese image.
- Every English route uses
  `/brand/generated/open-graph-en-1200x630.png`, the English-neutral derivative.
- The Vietnamese tagline must never appear on an English route or its Open
  Graph image.

Both images are 1200 × 630. The English PNG and its SVG source live under
`web/public/brand/generated/`; approved ZIP masters remain byte-identical.
