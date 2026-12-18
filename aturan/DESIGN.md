---
version: alpha
name: Baby Shop by Netti
description: "Single light-theme storefront design system: soft rose #DB2777/#BE185D accent on cool slate #F8FAFC, Plus Jakarta Sans without alternates, tabular numeric prices, and 44px touch targets."
colors:
  primary: "#DB2777"
  primary-soft: "#F472B6"
  primary-light: "#FCE7F3"
  primary-subtle: "#FDF2F8"
  rose-dark: "#9D174D"
  cta: "#BE185D"
  cta-hover: "#9D174D"
  on-cta: "#FFFFFF"
  background: "#F8FAFC"
  surface: "#FFFFFF"
  text: "#0F172A"
  text-body: "#334155"
  text-muted: "#64748B"
  border: "#E2E8F0"
  success-bg: "#ECFDF5"
  success-text: "#065F46"
  warning-bg: "#FFFBEB"
  warning-text: "#92400E"
  neutral-bg: "#F1F5F9"
  neutral-text: "#64748B"
  scrim: "rgba(15, 23, 42, 0.52)"
typography:
  display:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 44px
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.02em"
    fontFeature: '"salt" 0, "ss01" 0, "ss02" 0'
  heading-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.01em"
    fontFeature: '"salt" 0, "ss01" 0, "ss02" 0'
  heading-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0em"
    fontFeature: '"salt" 0, "ss01" 0, "ss02" 0'
  body-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
    fontFeature: '"salt" 0, "ss01" 0, "ss02" 0'
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
    fontFeature: '"salt" 0, "ss01" 0, "ss02" 0'
  label:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0em"
    fontFeature: '"salt" 0, "ss01" 0, "ss02" 0'
  price:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 20px
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "0em"
    fontFeature: '"salt" 0, "ss01" 0, "ss02" 0, "tnum" 1'
  price-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0em"
    fontFeature: '"salt" 0, "ss01" 0, "ss02" 0, "tnum" 1'
rounded:
  sm: 8px
  md: 16px
  lg: 20px
  full: 9999px
spacing:
  base: 4px
  space-1: 4px
  space-2: 8px
  space-3: 12px
  space-4: 16px
  space-5: 20px
  space-6: 24px
  space-8: 32px
  touch-target: 44px
  container-max: 1240px
  mobile-bottom-reserve: 88px
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: "ease-out"
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: "cubic-bezier(0.22, 1, 0.36, 1)"
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: "ease-out"
  mobile-sheet:
    duration: 240ms
    delay: 0ms
    timingFunction: "cubic-bezier(0.22, 1, 0.36, 1)"
  hero-slide:
    duration: 300ms
    delay: 0ms
    timingFunction: "cubic-bezier(0.22, 1, 0.36, 1)"
components:
  button-primary:
    backgroundColor: "{colors.cta}"
    textColor: "{colors.on-cta}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: 10px
    height: 44px
  button-primary-hover:
    backgroundColor: "{colors.cta-hover}"
    textColor: "{colors.on-cta}"
    rounded: "{rounded.full}"
    height: 44px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.rose-dark}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: 10px
    height: 44px
  button-icon:
    backgroundColor: "{colors.primary-subtle}"
    textColor: "{colors.rose-dark}"
    rounded: "{rounded.full}"
    height: 44px
    width: 44px
  chip-default:
    backgroundColor: "{colors.neutral-bg}"
    textColor: "{colors.text-body}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: 10px
    height: 44px
  chip-active:
    backgroundColor: "{colors.primary-light}"
    textColor: "{colors.rose-dark}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: 10px
    height: 44px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 10px
    height: 44px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: 16px
  product-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: 12px
  price-text:
    textColor: "{colors.cta}"
    typography: "{typography.price}"
  pickup-info:
    backgroundColor: "{colors.primary-subtle}"
    textColor: "{colors.text-body}"
    rounded: "{rounded.md}"
    padding: 16px
  mobile-bottom-nav:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-muted}"
    height: 64px
---

# Baby Shop by Netti — Design System

## Overview

Baby Shop by Netti is a **warm, trustworthy neighborhood baby shop** translated into a
single light-theme e-commerce storefront. The mood is **clean, gentle, and efficient**:
cool-slate canvas (`#F8FAFC`) keeps product photos and prices legible, while a single
soft-rose accent family (`#DB2777` / `#BE185D`) marks the one primary action per view.
The interface is mobile-first, never decorative at the cost of speed, and speaks honestly:
no fake ratings, sold counts, discounts, points, or promo codes.

Implementation source of truth: `src/app/globals.css`; UX and motion rules:
`STYLE.md`; performance budgets: `PERFORMANCE_BUDGET.md`.

## Colors

The palette is a **60:30:10** composition: 60% cool-slate canvas, 30% white surfaces and
slate text, 10% soft-rose accent for CTAs, active tabs, focus rings, and badges.

- **Primary (#DB2777):** Soft rose for active states, focus rings, and outline actions.
- **CTA (#BE185D):** Deeper rose for primary buttons with white text; meets WCAG AA on white.
- **Background (#F8FAFC):** Cool slate canvas that keeps white cards distinct.
- **Surface (#FFFFFF):** Cards, header, drawers, inputs.
- **Text (#0F172A) / Text Body (#334155) / Text Muted (#64748B):** Primary, long-form, and metadata text.
- **Border (#E2E8F0):** Quiet separators; focus uses primary rose.
- **Success / Warning / Neutral pairs:** Status only, never decorative.
- **Single light theme:** no dark mode and no animated theme switching. No colors outside this
  soft-rose and cool-slate family.

## Typography

**Plus Jakarta Sans** is the only typeface, self-hosted via `@fontsource/plus-jakarta-sans`
(weights 400/600/700/800). The browser is locked to standard glyphs **without stylistic
alternates**: `font-feature-settings: "salt" 0, "ss01" 0, "ss02" 0;`
`font-variant-alternates: normal;`.

- **Display / heading:** 800/700 weight, tight line-height `1.15–1.2`.
- **Body:** 400 weight, `1.5` line-height, left aligned; long paragraphs are never centered.
- **Labels and buttons:** 700 weight, sentence case.
- **Prices, discounts, quantities, weights, countdowns, and subtotals:** use
  `font-variant-numeric: tabular-nums` (the numeric tokens also set `"tnum" 1`) and
  right-aligned columns where numbers are compared.
- Icons come from Phosphor through `src/components/icons/StoreIcons.tsx`; raw emoji are not UI icons.

## Layout

Mobile-first with an 8px/4px rhythm. Pages use a **1240px max-width container** with 16px
side padding. Mobile (375–767px) uses a 2-column product grid (`12px` gap), a fixed
4-item bottom navigation, and at least `88px` bottom padding on `.main-content`.
Desktop (≥1024px) uses a 4-column product grid (`16px` gap) and a sticky search header.

- Spacing is always a multiple of 4px (`4, 8, 12, 16, 20, 24, 32px`).
- Interactive targets (header icons, drawer close, qty steppers, variant chips, copy buttons)
  are at least **44×44px**.
- Sticky mobile CTAs sit above `MobileBottomNav` with `64px + safe-area` offset.
- No horizontal overflow at 390px or 1440px.

## Elevation & Depth

Depth is **whisper-soft and functional**: a subtle border plus small slate shadows for cards,
and a layered floating shadow only for drawers, popovers, search suggestions, and modals.
Hero surfaces may use a soft rose glow. No heavy/hard drop shadows, no 3D, no glassmorphism.

## Shapes

Soft rounded geometry: `8px` for inputs and small chips, `16px` for cards and panels,
`20px` for large sheets, and pill (`9999px`) for buttons, chips, and icon buttons.
Concentric radii: child radius = parent radius − padding.

## Motion & Micro-interaction

Motion is quick and understated, **GPU-only** (`transform` and `opacity`): general feedback
120–180ms, surfaces 160–240ms, hero slides at most 300ms. Easing for entering surfaces is
`cubic-bezier(0.22, 1, 0.36, 1)`. Never animate `width`, `height`, `top`, or `left` on
primary layout. Always honor `prefers-reduced-motion` through `MotionConfig reducedMotion="user"`.
Toasts appear top-center on mobile so they do not collide with the bottom nav.

## Voice & Content Strategy

- **Tone:** warm, clear, honest — like a helpful shop assistant ("Bunda").
- **Sentence case:** buttons, headings, labels, and menu items use sentence case.
- **No fictitious data:** prices, stock, promo codes, points, tiers, and affiliate commissions
  come from Netti BOS. When an endpoint is unavailable, show an honest empty/unavailable state.
- **Button labels:** verb + outcome (e.g. "Tambah ke keranjang", "Salin kode referral"),
  never "OK" or "Submit".
- **Errors and empty states:** state what failed, why, and the next action.
- **Numbers:** format Rupiah as `Rp 50.000`; tabular numerals; dates use Indonesian short month.

## Components

- **Primary button:** gradient rose `#DB2777 → #BE185D`, white text, pill, 44px high.
- **Secondary button:** white surface, rose-dark text, subtle border, pill, 44px high.
- **Chips:** 44px high; default neutral; active uses primary-light background and rose-dark text.
- **Inputs:** white, 1.5px slate border, `8px` radius, focus ring primary-light; label always above field.
- **Panels/cards:** white, 1px `#E2E8F0` border, `16px` radius, 16px/20px padding.
- **Price text:** CTA rose, 800 weight, tabular numerals.
- **Pickup info card:** primary-subtle surface, text-body copy, `16px` radius, shows location name,
  configured street address only, pickup hours, and Rp 0.
- **Bottom nav:** white surface, 4 equal columns, 64px high, safe-area padding, active item rose.

## Do's and Don'ts

- Do use the primary/CTA rose only for the single most important action per screen.
- Do keep prices, discounts, quantities, and subtotals in `tabular-nums`.
- Do keep all touch targets at least 44px and reserve space for the mobile bottom nav.
- Do show honest unavailable/empty states when BOS data is missing.
- Don't invent promo codes, points, tiers, commissions, ratings, or sold counts.
- Don't use raw emoji as icons, dark mode, heavy shadows, 3D/WebGL, or drag-and-drop in buyer pages.
- Don't animate layout properties; use `transform` and `opacity` only.
- Don't exceed WCAG AA contrast for text on its surface; white text belongs on CTA `#BE185D`.
