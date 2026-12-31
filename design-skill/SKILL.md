---
name: gym-software-design
description: Design rules for the gym management software (all branded copies). Use when building or changing any screen so the whole app looks calm, modern and minimal, with each gym in its own colour and both light and dark mode. Written from the two references Kanza chose: sleek.design and Expo's design skills (expo-design-system, expo-native-ui).
---

# Gym software design guide (v2)

Written in our own words from two public references Kanza picked on Dec 30: sleek.design (an app-design tool whose idea is "every app gets its own identity, planned before screens are drawn, and every screen matches") and Expo's design skills (tokens, a 4-point spacing grid, an Apple-style type ramp, semantic colours, native-feeling controls). The earlier neon version is retired.

## Principles
1. **One identity per gym.** Plan the look first: the gym's own colour is the single accent, its logo leads the sidebar, login and receipts. Nothing else competes with it.
2. **Every screen matches.** All spacing, radius, type and colour come from the tokens below. No one-off values.
3. **Calm by default.** Neutral surfaces, no glow, no heavy gradients. Colour is used for meaning: accent for actions and progress, red for overdue, amber for due soon, green for paid.
4. **Numbers first.** Big tabular figures, short form for large amounts (Rs 146k), units small and muted after the number.
5. **Native feel.** Segmented controls, grouped lists, switches and pill buttons behave like the phone and Windows controls people already know. Tap targets at least 40px.

## Tokens
- **Spacing (4-point grid):** 4, 8, 16, 24, 32, 48. Screen padding 24 (16 on phones). Gaps between cards 16.
- **Radius:** 8 (chips), 12 (buttons, inputs, list rows), 16 (cards), full (pills, avatars).
- **Type ramp:** large title 34/700, title 22/600, headline 17/600, body 15/400, subhead 13/400, caption 12/400. Numbers use tabular figures.
- **Font:** Segoe UI Variable on Windows, then the system UI font.
- **Shadows:** card 0 1px 2px rgba(0,0,0,.05) plus 0 1px 0 border; raised 0 8px 24px rgba(0,0,0,.08) for dialogs only.
- **Motion:** 150 ms for press and toggle, 250 ms for appear and disappear. Off when the system asks for reduced motion.

## Colour roles (semantic)
| Role | Light | Dark |
|---|---|---|
| background | #f2f2f7 | #000000 |
| card | #ffffff | #1c1c1e |
| grouped row / fill | #f2f2f7 | #2c2c2e |
| separator | rgba(60,60,67,.14) | rgba(84,84,88,.6) |
| label | #000000 | #ffffff |
| secondary label | #6b6b70 | #98989f |
| accent | the gym's colour | the gym's colour lifted 22% toward white |
| on accent | white or black, whichever reads better | same rule |
| success / warning / danger | #248a3d / #b25000 / #d70015 | #30d158 / #ff9f0a / #ff453a |

## Components
- **Sidebar:** card-coloured, logo + gym name at top, nav rows with 18px line icons; the selected row is tinted with the accent at 12% and shows the label in the accent.
- **Top bar:** large page title on the left of the content, search field, light/dark toggle, notifications, avatar.
- **Cards:** card colour, 16 radius, 16–24 padding, hairline border, no gradient. Title = headline style, optional right-side segmented control or "See all".
- **Buttons:** primary = accent fill; secondary = grouped fill; destructive = danger text on grouped fill. Pressed = 70% opacity, disabled = 40%.
- **Lists:** grouped rows with avatar, two lines of text and a right-aligned value; separators inset from the avatar.
- **Status:** small pills tinted 12% with the role colour.
- **Charts:** thin, flat, accent only, light grid lines, labels in caption style. Rings: one accent ring on a fill track.
- **Forms:** inputs on grouped fill, label above in subhead style.

## Light and dark
Toggle in the top bar, remembered on the device. Both modes use the same layout; only the semantic colours change.

## Checklist before shipping a screen
Long names, empty lists, no photo, 360px wide window, light and dark, keyboard focus visible.
