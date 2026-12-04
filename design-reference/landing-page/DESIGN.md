---
name: "Tabibi Go — Healthcare-at-Home Design System"
description: "Calm, trustworthy, bilingual (Arabic RTL / English LTR) clinical-editorial design system for Tabibi Go in Light and Dark modes."
---

## Overview

Tabibi Go is a premium healthcare-at-home platform for Egypt. Its visual identity balances human warmth with clinical professionalism, translating the quiet editorial trust of the login experience—deep-teal anchors, organic mosaic geometry, generous whitespace, and documentary elderly-care photography—into a complete bilingual public interface.

The design system is built around an **Editorial Clinical Minimalism** aesthetic. Light Mode relies on 85% crisp white and off-white surfaces with deep teal reserved for primary actions. Dark Mode uses layered dark-teal surfaces (never pure black) with medium teal for primary interactive elements and rare aqua precision highlights.

## Colors

The palette preserves Tabibi Go's seven-color brand system across independent Light and Dark Mode compositions.

- **Deep Teal (`#00666B`)** is the primary action color in Light Mode and a decorative anchor in Dark Mode.
- **Medium Teal (`#39A8AD`)** is decorative in Light Mode and becomes the primary interactive color in Dark Mode, paired with dark-teal-black text (`#031416`) for >= 4.5:1 contrast.
- **Aqua (`#73FFFF`)** is strictly limited in Dark Mode to tiny precision details (focus rings, status dots, active indicators). Never use it for body text or large backgrounds.
- **Soft Orange (`#F2A65A`)** is a small supplementary accent only (never for primary buttons or large text blocks).

```yaml
colors:
  accent-orange: "#F2A65A"
  decorative-teal: "#39A8AD"
  light:
    canvas: "#F7F7F8"
    surface: "#FFFFFF"
    on-surface: "#051B1D"
    on-surface-secondary: "#3E5759"
    on-surface-muted: "#617476"
    primary: "#00666B"
    on-primary: "#FFFFFF"
    primary-hover: "#00575B"
    primary-pressed: "#004A4E"
    primary-soft: "#E6F2F2"
    on-primary-soft: "#051B1D"
    border: "#E3E8E8"
    border-strong: "#C9D3D4"
    input-border: "#7E9193"
  dark:
    deepest: "#031416"
    canvas: "#051B1D"
    surface: "#0B2629"
    surface-secondary: "#0F2D30"
    surface-elevated: "#12353A"
    on-surface: "#E8F1F1"
    on-surface-secondary: "#A7BABB"
    on-surface-muted: "#7F9596"
    primary: "#39A8AD"
    on-primary: "#031416"
    primary-hover: "#5CC0C4"
    aqua: "#73FFFF"
    decorative-teal: "#00666B"
    brand-surface: "#003339"
    border: "#17393D"
    border-strong: "#244F54"
    input-border: "#4A6D70"
```

## Typography

**IBM Plex Sans Arabic** serves as the unified primary sans-serif for both Arabic and English copy (weights 400, 500, 600, 700). **Instrument Serif** (Italic) provides the English editorial accent, and **Amiri** provides the Arabic editorial accent—reserved strictly for a single emphasized word or phrase in hero/intro headlines, never applied to every heading.

Body copy is 16px or larger with 1.5–1.6 line-height. Headings use tight tracking and `text-balance`.

```yaml
typography:
  display-lg:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 56px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.3px
  display-editorial:
    fontFamily: "Instrument Serif"
    fontSize: 52px
    fontWeight: 400
    lineHeight: 56px
    letterSpacing: -0.5px
  display-editorial-mobile:
    fontFamily: "Instrument Serif"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 38px
    letterSpacing: -0.25px
  display-editorial-ar:
    fontFamily: "Amiri"
    fontSize: 52px
    fontWeight: 700
    lineHeight: 62px
  display-editorial-ar-mobile:
    fontFamily: "Amiri"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 42px
  headline-lg:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.3px
  headline-lg-mobile:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.2px
  headline-sm:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
  body-lg:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28px
  body-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  label-lg:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
  label-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  label-sm:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
```

## Layout & Spacing

The layout uses a **Fluid Grid** on mobile (min 320px, 16px–20px page margins), a 2-column adaptive grid on tablet (`768px`), and a **12-column Fixed-Max-Width Container** (`1200px` max-width) on desktop (`1280px`). Spacing follows a strict **4px-based rhythm**. CSS logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`, `text-end`) ensure seamless Arabic RTL and English LTR mirroring.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section-sm: 48px
  section-lg: 80px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is established through whitespace, typography, thin borders (`#E3E8E8` in Light Mode, `#17393D` in Dark Mode), and subtle surface elevation rather than heavy drop shadows.

- **Light Mode**: Standard cards rest on `#FFFFFF` with a 1px `#E3E8E8` border and no heavy shadow. Interactive hovered cards use a soft shadow tinted with dark teal black (`rgba(5, 27, 29, 0.08)`).
- **Dark Mode**: Depth comes from stepped dark-teal surfaces (`#051B1D` canvas → `#0B2629` card → `#0F2D30` secondary → `#12353A` elevated) with `#17393D` borders and a subtle 1px top-edge white highlight (`rgba(255, 255, 255, 0.05)`).
- **Restrained Gradients**: Use at most `linear-gradient(135deg, #00666B 0%, #003339 100%)` for limited brand panels and a subtle top-center aqua radial glow in Dark Mode.

## Shapes

Buttons and inputs use **8px** rounded corners (`DEFAULT`). Cards use **12px to 18px** rounded corners (`md`, `lg`, `xl`), never sharp corners. Badges and verification pills are **pill-shaped** (`9999px`). Organic mosaic tiles use circles, arches, bowls, one-sided leaves, and petal shapes with logical corner radii that mirror automatically in RTL.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 18px
  full: 9999px
```

## Motion & Micro-interaction

Motion is calm, clinical, and respectful of `prefers-reduced-motion`. Interactive state changes take `240ms` with smooth ease-out curves. The brand introduction mosaic floats slowly (`8s`–`12s` ease-in-out) with 8–20px drift and 1–3 degree rotation, halting completely when reduced motion is preferred.

```yaml
motion:
  state-change:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  mosaic-entrance:
    duration: 700ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  ambient-float:
    duration: 9000ms
    delay: 0ms
    timingFunction: ease-in-out
```

## Voice & Content Strategy

- **Tone of Voice**: Calm, reassuring, clinical yet human, and dignified. Avoid hype, buzzwords, or exaggerated claims.
- **Bilingual Integrity**: Arabic is primary RTL (`/`) and English is LTR (`/en`). Phone numbers, medical IDs, prices, and ratings remain directionally isolated (`dir="ltr"` where needed inside RTL).
- **Verification & Trust**: Always pair visual verification markers or star icons with explicit text (e.g., `"Verified"`, `"4.9 from 128 reviews"`). Never communicate status by color alone.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
