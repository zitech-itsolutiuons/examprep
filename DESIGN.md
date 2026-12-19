# ExamPrep design system

The website and standalone offline app share ExamPrep's warm, approachable visual language. The website keeps its existing navigation and study workflows; the shared design expresses through color roles, typography, surfaces, and controls rather than forcing mobile navigation onto administration screens.

## Color

| Role | Light | Dark |
| --- | --- | --- |
| Canvas | `#F6F5FB` | `#181724` |
| Surface | `#FFFFFF` | `#222131` |
| Raised surface | `#FBFAFF` | `#29273A` |
| Text | `#25233D` | `#F3F1FB` |
| Muted text | `#625F74` | `#B7B3C9` |
| Border | `#E8E5F0` | `#3A374D` |
| Primary | `#4A32B7` | `#C8BEFF` |
| Primary text | `#FFFFFF` | `#211B3F` |
| Mint status | `#126F5B` | `#8EDBC3` |
| Coral status | `#A34234` | `#FFB6A8` |

The website's HSL theme tokens live in `src/app/globals.css`; the app's corresponding values live in `apps/mobile/src/lib/study-data.ts`.

## Typography and components

- Use the platform sans-serif stack used by the app; prioritize legibility and concise hierarchy.
- Keep surfaces flat and clearly separated by the palette's fine border. Avoid decorative grids, glows, and heavy shadows.
- Use softly rounded controls and cards. Inputs are 48px high; primary buttons are at least 44px high.
- Preserve visible keyboard focus, readable muted text, and distinct light and dark themes.

## Layout

- Keep the mobile app's compact, single-column composition on narrow screens.
- On the website, preserve the wider desktop workspace and its existing navigation so student, guest, and admin workflows remain practical.
- Use the shared app shell for authenticated areas and the same brand, theme control, surfaces, and footer treatment for public and authentication pages.
