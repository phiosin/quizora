# Quizora · UX requirements (draft for discussion)

Status: decisions taken 2026-12-15 (see section 0). Look foundation and runs are built. Visual mock: `docs/ux-concept.html` (open via the dev server at `/quizora/docs/ux-concept.html`).

## 0. Decisions
- Look: **B, night cabinet**. Background: drifting gold ink diagrams (science classics, explorer things, mechanics) with motifs floating away.
- **No emojis** in the UI: our own hand-drawn line icons and boss portraits instead.
- **Roguelike runs:** each run starts at Bronze with 3 hearts; losing to a boss costs a heart; out of hearts = run over. Unlocked games stay across runs (later: power-ups and achievements too).
- **Identity:** type a name and play, no PIN (sabotage accepted). Progress stays on the phone, no sync.
- Order: the look everywhere first, then onboarding and profile.

## 1. Look and feel
- **Direction B, "night cabinet of curiosities"** (recommended): today's dark, playful base plus gold hand-drawn line art (compasses, waves, constellations, stars), a serif display font with character (Fraunces) for headings and numbers, a handwritten accent (Caveat) for taunts, hints and annotations, and the current rounded font (Nunito) for everything else.
- Alternative A, "explorer's journal": parchment, ink and passport stamps. More artsy, but bright and a bigger break.
- **Background:** one SVG doodle tile per level, drifting slowly (transform only, ~90 s loop) with a few twinkles. Same on all screens, so the app feels like one place. Off with "reduce motion".
- **Level backdrops:** each Journey level has its own scenery in the same line style: 🥉 study, 🥈 harbour, 🥇 desert, 💠 jungle, 💎 ice, 👑 observatory. The home screen and Arcade use your current level's backdrop.
- **Buttons and cards:** less flat. A chunky "pressable" primary button (solid colour plus a darker bottom edge), cards with a hairline gold border, and illustrated tiles for themes and games.

## 2. Motion language (consistent everywhere)
| Moment | Animation |
|---|---|
| Screen change | Card slides up and fades in (200 ms); going back slides down |
| Reward (star, achievement, Atlas stamp) | One shared "stamp": thud, slight rotation, ink splash, low sound |
| Quiz theme change | Card flip (exists) |
| Totals, scores | Count up (exists on the finish screen) |
| Level up | Backdrop cross-fades to the next scenery while the trail draws itself to the new node |
| Boss appears | Full-screen portrait slides in, taunt is "handwritten" letter by letter |

## 3. First launch (onboarding, under a minute)
1. **Splash:** the logo draws itself in ink; tagline "Curious about everything?".
2. **Name:** "What should we call you?". If the name already exists: "Welcome back, Phil?" plus the PIN (see open questions).
3. **Avatar:** pick one of ~12 illustrated explorer animals (owl, fox, otter…), changeable later.
4. **Interests:** tap 2–3 themes you love (big illustrated tiles); optionally one you'd rather avoid.
5. **Play style:** 🛋️ Comfort zone · ⚖️ Balanced · 🎓 Learn new things.
6. **Peek at the Journey:** the 6-level trail with bosses as silhouettes, then straight into the first game (Timeline, Border Hop, Map: the hooks).

Returning on the same device: straight to home, no questions. On a new device, only step 2.

## 4. Home
- Top: logo, your avatar (opens the profile).
- Hero: the Journey trail at your level, star bar, next boss silhouette, one big "▶ Continue the journey".
- Below: Daily challenge card (with streak), open games and duels (as now), Practice.

## 5. Profile
- Avatar, name, title (Tourist → Globetrotter → Professor…), XP bar.
- Stats: games played, duel record, best score per level, accuracy per theme (small bars).
- Achievements as a stamp book: earned stamps in colour, locked ones as grey outlines with a hint.
- Atlas: mini world map filled with the countries you've named or found, with % per continent.
- Power-up inventory.
- Settings: interests, play style, language, sound, change avatar.

## 6. Open questions
- Direction A or B (or a mix)?
- Identity: names are free to claim today, so anyone can type your name and play as you, which matters once progress is stored online. Add a 4-digit PIN when you claim a name? (Needs one new column in Supabase.)
- Should progress sync across devices (Supabase) or stay on the phone?
- How much freedom at the start: everyone starts at Bronze, or a "skip ahead" placement game for experienced players?
