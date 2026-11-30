---
name: KaamBolo
colors:
  surface: '#141311'
  surface-dim: '#141311'
  surface-bright: '#3b3936'
  surface-container-lowest: '#0f0e0c'
  surface-container-low: '#1d1b19'
  surface-container: '#211f1d'
  surface-container-high: '#2b2a27'
  surface-container-highest: '#363432'
  on-surface: '#e6e2de'
  on-surface-variant: '#e0c0b1'
  inverse-surface: '#e6e2de'
  inverse-on-surface: '#32302e'
  outline: '#a78b7d'
  outline-variant: '#584237'
  surface-tint: '#ffb690'
  primary: '#ffb690'
  on-primary: '#552100'
  primary-container: '#f97316'
  on-primary-container: '#582200'
  inverse-primary: '#9d4300'
  secondary: '#4ae176'
  on-secondary: '#003915'
  secondary-container: '#00b954'
  on-secondary-container: '#004119'
  tertiary: '#ffb3ad'
  on-tertiary: '#68000a'
  tertiary-container: '#ff6a64'
  on-tertiary-container: '#6c000b'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#ffdbca'
  primary-fixed-dim: '#ffb690'
  on-primary-fixed: '#341100'
  on-primary-fixed-variant: '#783200'
  secondary-fixed: '#6bff8f'
  secondary-fixed-dim: '#4ae176'
  on-secondary-fixed: '#002109'
  on-secondary-fixed-variant: '#005321'
  tertiary-fixed: '#ffdad7'
  tertiary-fixed-dim: '#ffb3ad'
  on-tertiary-fixed: '#410004'
  on-tertiary-fixed-variant: '#930013'
  background: '#141311'
  on-background: '#e6e2de'
  surface-variant: '#363432'
typography:
  headline-lg:
    fontFamily: Plus Jakarta Sans, Noto Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Plus Jakarta Sans, Noto Sans
    fontSize: 22px
    fontWeight: '700'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans, Noto Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter, Noto Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 26px
  body-md:
    fontFamily: Inter, Noto Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter, Noto Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-lg:
    fontFamily: Plus Jakarta Sans, Noto Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Plus Jakarta Sans, Noto Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 18px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Plus Jakarta Sans, Noto Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.04em
  mono-sm:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 0.75rem
  margin: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.25rem
  space-xl: 1.5rem
---

## Brand & Style

This design system is built for a voice-first daily construction site-reporting mobile application tailored for Indian supervisors and contractors. The brand personality is **industrial-but-friendly, trustworthy, and simple**—combining the rugged clarity of safety gear with the approachable warmth of a conversational assistant.

### Target Audience & Emotional Response
Supervisors and contractors on active construction sites operate in bright sunlight, noisy environments, and often wear work gloves while holding a phone one-handed. The UI must evoke **immediate confidence, zero friction, and effortless control**, removing the intimidation of complex forms in favor of a calm, voice-driven workflow.

### Design Style
The aesthetic blends **High-Contrast / Bold** legibility with **Tactile / Modern** ergonomics:
- **Sunlight-Ready Dark Mode:** Deep charcoal and stone-dark surfaces eliminate screen glare while maximizing contrast for off-white typography and safety-orange accents.
- **Glove-Friendly Ergonomics:** Oversized 56px minimum tap targets, generous spacing, and bold rounded cards (16px–20px radius) ensure accurate one-handed operation without visual clutter.
- **Multilingual & Voice-First:** Clear visual hierarchy prioritizes the active listening state, spoken transcript, and quick-confirm actions, seamlessly supporting Latin and Indic scripts (Hindi, Tamil, Telugu).

## Colors

The palette is engineered for high-glare outdoor readability on mobile screens, pairing deep stone-dark neutrals with high-visibility safety accents.

### Surface & Neutral Hierarchy
- **Canvas Background (`#141311`):** Deep charcoal base that reduces eye strain and anchors the interface.
- **Elevated Card Surface (`#1E1C19`):** Warm stone-dark surface for primary report cards, transcript containers, and bottom sheets.
- **Interactive / Secondary Surface (`#292622`):** Slightly lighter stone tone for input fields, inactive chips, and pressed states.
- **Primary Text (`#F7F4EF`):** High-contrast warm off-white for headlines, transcripts, and primary labels, avoiding the harshness of pure `#FFFFFF`.
- **Debug Console Surface (`#0B0D10`):** Terminal-dark background reserved exclusively for the collapsible developer/diagnostic drawer, paired with monospace green and cyan text accents.

### Accent & Semantic Roles
- **Primary (`#F97316` / `#FB923C`):** Safety-helmet orange used for the primary voice-record CTA, active navigation states, and key highlights.
- **Confirm / Save (`#22C55E`):** Emerald green reserved for report submission, verified entries, and completion states.
- **Alert / Listening Pulse (`#EF4444`):** Crimson red indicating active microphone recording, site blockers, and open safety/material issues.
- **Warning (`#F59E0B`):** Warm amber for validation prompts, missing quantities, and low-confidence voice transcriptions.

## Typography

The typographic scale prioritizes instant outdoor legibility and multilingual clarity, pairing friendly geometric sans-serifs with universal Indic script support.

### Font Pairing & Script Support
- **Headlines & Labels (`Plus Jakarta Sans`):** Rounded, open letterforms create a welcoming, human tone for site supervisors while maintaining strong weight at a glance.
- **Body & Transcripts (`Inter`):** High x-height and clean apertures ensure live voice transcripts and daily log summaries remain crisp in bright sunlight.
- **Indic Fallback (`Noto Sans`):** Configured as the immediate fallback across all headline, body, and label styles to render Hindi, Tamil, and Telugu scripts with balanced proportions.
- **Debug Console (`JetBrains Mono`):** Used exclusively inside the collapsible diagnostic drawer for timestamps, JSON payloads, and ASR confidence logs.

### Mobile-First Scale
Because the primary experience is handheld on-site, headline sizes cap at `28px` (`headline-lg`) to prevent awkward wrapping on narrow screens, while body text defaults to `16px`–`18px` for effortless scanning at arm's length.

## Layout & Spacing

The layout uses a **4-column fluid mobile grid** with `1rem` (`16px`) outer margins and `0.75rem` (`12px`) gutters, engineered for one-handed thumb reach and gloved accuracy.

### Rhythm & Ergonomics
- **56px Minimum Tap Targets:** Every interactive element—microphone triggers, confirm buttons, and category chips—must occupy at least `56px` in height, separated by `space-sm` (`8px`) or `space-md` (`16px`) gaps to prevent accidental taps.
- **Thumb-Zone Anchoring:** Primary voice controls and save actions sit in the lower third of the viewport, while read-only site summaries and date headers occupy the top third.
- **Responsive Adaptation:** On tablet viewports (`>= 768px`), the layout expands to an 8-column grid with `1.5rem` (`24px`) margins, allowing the live transcript and structured report preview to sit side-by-side.

## Elevation & Depth

Visual hierarchy relies on **tonal layers** rather than drop shadows, which lose effectiveness on dark surfaces in bright outdoor light.

- **Tonal Stacking:** Depth is communicated by stepping through the warm charcoal surface tiers: `#141311` (base canvas) -> `#1E1C19` (report cards and bottom sheets) -> `#292622` (nested inputs, chips, and active states).
- **Low-Contrast Outlines:** Where cards or interactive containers need sharper separation in direct sunlight, apply a subtle `1px` ghost border using `rgba(247, 244, 239, 0.08)`.
- **Active State Glow:** Only the primary voice-recording button uses a soft ambient pulse (`#EF4444` or `#F97316` at 20% opacity) to signal active microphone capture.

## Shapes

The shape language is **boldly rounded** (`roundedness: 2`), softening the industrial palette into an approachable, tactile interface.

- **Cards & Containers:** Primary report cards and modal sheets use `16px` (`1rem`, `rounded-lg`) to `20px` (`1.25rem`) corner radii, giving them a sturdy, physical badge-like presence.
- **Buttons & Chips:** Action buttons and quick-select chips use `12px`–`16px` radii or full pill shapes (`rounded-full`) for the central voice-record button.
- **Debug Console:** The collapsible diagnostic drawer uses tighter `8px` (`0.5rem`) corners to visually distinguish technical logs from the main supervisor workflow.

## Components

All components enforce a **56px minimum tap target**, high-contrast `#F7F4EF` text, and clear semantic color coding.

### Voice Record Trigger (Hero Component)
- **Resting State:** A `72px`–`80px` circular pill button in safety-helmet orange (`#F97316`) anchored at the bottom center, featuring a high-contrast microphone icon.
- **Listening State:** Transitions to crimson red (`#EF4444`) with an expanding radial pulse ring and a live waveform indicator.

### Buttons
- **Primary Action (Confirm / Save):** Full-width or prominent pill/rounded button (`56px` height, `16px` radius) in emerald green (`#22C55E`) with dark charcoal (`#141311`) or `#F7F4EF` bold `label-lg` text.
- **Secondary Action:** `#292622` background with a `1px` ghost border (`rgba(247, 244, 239, 0.12)`) and `#F7F4EF` label.

### Cards (Daily Report & Issue Cards)
- **Structure:** `#1E1C19` background, `16px`–`20px` corner radius, and `space-md` (`16px`) internal padding.
- **Status Strip:** Cards representing blockers or open issues display a `4px` left accent bar in crimson red (`#EF4444`) or warm amber (`#F59E0B`) for validation warnings.

### Chips
- **Category & Quick-Tag Chips:** `56px` touch-friendly height (or `44px` visual pill with `56px` hit-slop), `#292622` default fill, transitioning to `#F97316` with high-contrast text when selected.

### Input Fields
- **Voice-Editable Fields:** `#292622` surface, `16px` radius, `56px` minimum height, and `16px` (`body-md`) text. Focus states use a `2px` `#F97316` border.

### Lists, Checkboxes & Radio Buttons
- **Lists:** Generous `space-sm` (`8px`) vertical gaps between `56px+` list rows, avoiding hairline dividers in favor of tonal card separation.
- **Checkboxes & Radios:** Oversized `28px` visual controls inside a `56px` tap target, using `#F97316` or `#22C55E` fill when checked.

### Collapsible Debug Console
- **Container:** Terminal-dark (`#0B0D10`) drawer with `JetBrains Mono` (`12px`) text, using green (`#22C55E`) and cyan accents for ASR confidence scores and payload inspection.