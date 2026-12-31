# VISUAL.md — GRAND BELLHOP: SKY TOWER

## Aesthetic Direction
Crisp **integer-scaled pixel art** (`180×320` internal buffer per shaft, nearest-neighbor blitted at `×2` to `360×640` canvases) framed inside a high-contrast 16:9 esports booth cabinet (`1280×720` primary, responsive down to `390px` mobile with zero sideways scroll).

## Dual Theme Palettes (100% Original, Non-Riot IP)
### 1. Sky Tower (Default Cloud9 Booth Theme)
- **Cabinet Backdrop**: `#061325` deep navy with subtle radial cyan booth glow `#00AEEF26`.
- **Frame / Trim**: `#0B2545` navy, `#00AEEF` sky-cyan primary accent, `#F2C94C` brass gold for `PERFECT` bands and combos.
- **Interior Rooms**: Warm sunlit cream `#FBF4E4` / `#E9DCBC` walls for unmistakable 10-foot booth legibility (never dark-on-dark neon).
- **Verdict Semantics**: Emerald `#22C55E` (`GOOD` / `PICK UP`), Brass Gold `#F2C94C` (`PERFECT DING!`), Alert Red `#EF4444` (`WALKOUT -$150`).
- **Floors**: `1F FAN LOBBY`, `2F MERCH CAFE`, `3F WATCH PARTY`, `4F PRO LOUNGE`, `5F SKY STAGE`.
- **Archetypes**: `Caster`, `Coach`, `Superfan`, `Captain`.

### 2. 1968 Hotel (Classic Toggle)
- Preserves the original Wes-Anderson burgundy (`#7C1D26`), sunlit cream (`#FBF4E4`), and brushed brass (`#D99B26`) cutaway palette (`1F LOBBY` ~ `5F TERRACE`; `Baron`, `Chef`, `Diva`, `Aviator`).

## Readability & Accessibility Rules
- Exact nearest-neighbor pixel rendering (`image-rendering: pixelated`).
- High contrast tabular numerals (`font-variant-numeric: tabular-nums`) on the 60.0s countdown clock, tug-of-war lead delta, and Top-10 leaderboard.
- Unmistakable player state differentiation: `HOLD` button visually depresses; `Solo` mode dims P2 keyboard controls and labels the right shaft `BOT · <TIER>` or `#1 GHOST`.
- `[hidden] { display: none !important; }` enforced on overlays so zero drawers leak onto initial screen.
