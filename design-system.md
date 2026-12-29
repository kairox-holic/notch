# Notch Design System (iOS-inspired)

Single source of truth for visual tokens. The CSS variables at the top of the
"iOS design system" block in `src/renderer/styles.css` mirror these values.

## Stack

Current stack: Electron + HTML/CSS/JS (vanilla). No framework was added.
Tokens are plain CSS variables, so the same values can be copied into SwiftUI,
React Native, or Tailwind later.

## Typography

| Role | Token | Size / weight | Notes |
| --- | --- | --- | --- |
| Large title | `--type-title` | 28px / 700, -0.6px | Panel headings |
| Title 2 | `--type-title-2` | 22px / 700, -0.4px | Track title, big numbers |
| Headline | `--type-headline` | 15px / 650 | Sheet and card titles |
| Body | `--type-body` | 13px / 500 | Main copy |
| Subhead | `--type-subhead` | 12px / 600 | Secondary text, buttons |
| Caption | `--type-caption` | 11px / 600 | Labels, meta |
| Micro | `--type-micro` | 10px / 650 | Uppercase chips |

Font stack: `-apple-system, "SF Pro Text", "SF Pro Display", "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif`.
On Windows, SF Pro is not installed, so Segoe UI Variable is the fallback. On macOS, real SF Pro is used. Bundle SF Pro only if you have a license.

Use `font-variant-numeric: tabular-nums` for timers, clocks, counters, temps, and progress times.
Sizes use `clamp()` where compact height is tight, so text stays readable when the notch is small.

## Color (semantic tokens)

| Token | Dark | Light | Role |
| --- | --- | --- | --- |
| `--label` | `#f5f5f7` | `#1c1c1e` | Primary text |
| `--label-2` | `rgba(235,235,245,0.64)` | `rgba(60,60,67,0.72)` | Secondary text |
| `--label-3` | `rgba(235,235,245,0.52)` | `rgba(60,60,67,0.62)` | Tertiary text (kept AA on surfaces) |
| `--separator` | `rgba(84,84,88,0.6)` | `rgba(60,60,67,0.2)` | Hairline dividers |
| `--fill` | `rgba(118,118,128,0.24)` | `rgba(118,118,128,0.14)` | Control fill |
| `--fill-strong` | `rgba(118,118,128,0.36)` | `rgba(118,118,128,0.22)` | Hover / pressed fill |
| `--grouped-bg` | `rgba(28,28,30,0.68)` | `rgba(255,255,255,0.72)` | Grouped inset cards |
| `--surface-bg` | `rgba(44,44,46,0.6)` | `rgba(255,255,255,0.78)` | Raised surface |
| `--surface-2` | `rgba(58,58,60,0.55)` | `rgba(242,242,247,0.9)` | Nested surface |
| `--sheet-bg` | `rgba(30,30,34,0.92)` | `rgba(250,250,252,0.96)` | Bottom sheets |
| `--scrim` | `rgba(0,0,0,0.4)` | `rgba(0,0,0,0.22)` | Sheet backdrop |
| `--grabber` | `rgba(235,235,245,0.3)` | `rgba(60,60,67,0.28)` | Sheet grabber |
| `--tint` | `rgb(var(--accent-rgb))` | same | Accent from cover art or user choice |
| `--destructive` | `#ff453a` | `#d70015` | Quit, delete |
| `--success` | `#30d158` | `#248a3d` | Live, charging, switches |
| `--warning` | `#ffd60a` | `#b25000` | Alerts |

Theme is set with `data-theme="dark|light"` on `<html>`. The Theme setting is
Dark, Light, or System (`prefers-color-scheme`). The closed idle notch stays black
in both themes, like a Dynamic Island, so the blue eyes keep high contrast.

WCAG AA: primary and secondary text pass 4.5:1 on their surfaces in both themes.
Tertiary text is reserved for captions and was raised from iOS defaults to pass.

## Layout & spacing

- Spacing scale: 4, 8, 12, 16, 20, 24 px (`--space-1` … `--space-6`).
- Radii: 8 (small), 12 (controls), 16 (cards), 20 (camera/stage), 24 (sheets), pill 999.
- Toolbar height: 60px. Panels sit 60px from the top, 16px side margins, 14px bottom.
- Tap targets: toolbar actions, tabs, transport buttons, and settings rows are at least 44px tall. Switches sit inside 48px label rows.
- Safe areas: the expanded notch keeps its top edge flush to the screen (`top: 0`); bottom sheets keep an 8px inset from the notch edge.

## Surfaces & depth

Single depth system: glass shell → grouped inset cards → hairline separators.
No nested drop shadows on cards. Sheets use one shadow plus a scrim.

## Navigation & controls

- Segmented pill tab bar (Media / Shelf / Tools / Camera) as the top navigation.
- Circular toolbar icon buttons (pin, AI, hand control, settings) and pill actions (Focus, Record).
- Grouped single-column settings list inside a bottom sheet, with a grabber.
- Focus, AI, and Hand control open as bottom sheets with a scrim; outside click or Esc closes them, as before.
- Native `<select>` and range inputs are styled with dark/light option colors.
- Switches use the iOS green on-state and spring knob.

## Motion

Tokens: `--dur-fast: 140ms`, `--dur-med: 260ms`, `--dur-sheet: 420ms`,
`--ease-ios: cubic-bezier(0.32, 0.72, 0, 1)`, `--spring-ios: cubic-bezier(0.34, 1.32, 0.42, 1)`.
Pointer-down feedback scales controls on `:active`. Sheets spring up without
blocking input. The existing "Smooth animations" setting and reduced-motion
media query still disable motion.

## States

- Empty: Shelf, Clipboard, Agenda, Tools, and AI have centered icon + text states.
- Loading: weather card pulses (skeleton-like), AI shows three-dot thinking, hand tracker shows loading status.
- Error: weather/AI/hand/camera errors show inline text and a toast; destructive actions use `--destructive`.

## Mapping to other stacks

- SwiftUI: map tokens to `Color` asset sets with light/dark variants; use `Font.system(size:weight:design:.rounded/.default)`, `.ultraThinMaterial` for sheets, `Form` + `Section` for settings, `Picker(.segmented)` for tabs, `.sheet` with detents.
- React Native/Expo: map tokens to a theme object + `useColorScheme()`; use `expo-blur` `BlurView`, `react-native-reanimated` springs, `@react-navigation/bottom-tabs` or custom segmented control.
- Tailwind/Next.js: export tokens as CSS variables and Tailwind theme `colors`/`borderRadius`; use `backdrop-blur` sparingly for the shell and sheets.
- This app keeps the existing single-window notch geometry, so sheets slide inside the notch instead of opening separate OS windows.
