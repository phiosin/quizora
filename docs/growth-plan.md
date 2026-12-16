# Quizora: growth plan

Goal: a quiz game that is fun, fair for a broad Western audience, and spreads on its own.
Money follows from a game people love; we only monetise once people come back daily.

## 1. Your requirements, structured

### A. Fair content (world knowledge, not German knowledge)
| # | Requirement | Status |
|---|---|---|
| A1 | Questions are general Western / world knowledge; no country-specific questions at low levels | Done for the quiz bank (77 local questions only from Platinum, max 1 per round) and timelines (national events only from Platinum) |
| A2 | Country-specific questions may appear at high difficulty, rarely | Done (Platinum+, one per round) |
| A3 | No too-specific US or UK questions either | Done for the clear cases; a full audit with region tags is still open (see C3) |
| A4 | Timeline (Chrono) not full of German events | World timeline was already global; year-guess and which-came-first no longer pull from the German/US/UK/ES/FR sets before Platinum |

### B. Varied games (heterogeneous, not map-heavy)
| # | Requirement | Status |
|---|---|---|
| B1 | Border Hop: only 2 routes when it comes up | Done (time limits shortened to match) |
| B2 | Fewer map rounds per game | Done: at most one map game per game (solo and duels) |
| B3 | Bronze games are not always the same 4 | Done: Bronze gets a guest game from Silver (year guess or which came first) |
| B4 | Border Hop at low levels repeats the same big countries | Open: penalise countries from your last few routes, not only within one round |

### C. Progression and screens
| # | Requirement | Status |
|---|---|---|
| C1 | One way to progress, levelling up is mandatory | Done (Arcade always at your Journey level) |
| C2 | Start screen as a treasure map: see the path immediately, 4 games on the way to the boss | Planned (Phase 1–2) |
| C3 | Between games: short summary of that game and where you are on the way to the boss | Planned (Phase 1) |
| C4 | Maybe more animation at the start | Planned with the map (trail draws to your new spot) |
| C5 | % of the best possible score at the end of a game | Done |

### D. The bigger goal
Viral, fun, attracts the masses of Western culture. Not a copy of other games: our own game formats
(Chrono, Border Hop, Cascade, Year slider are already unusual), but built on the ingredients that make
casual games successful.

## 2. What the consultant research says (summary)

Full report: from a research agent in this session; key sources are Wordle, Trivia Crack, QuizUp, HQ Trivia,
Duolingo, Candy Crush / Royal Match, GeoGuessr and Kahoot.

**What Quizora already does well:** unusually broad, original round types (our moat, and good for short video
clips); bosses with personality; async duels via link with no login; a distinctive look.

**The three things missing that made quiz and casual games spread:**
1. **A reason to come back daily.** No daily challenge, no streak. (Wordle, Duolingo: the daily habit is the engine.)
2. **A result worth sharing.** The share is a generic "I scored X". Wordle grew from ~90 to ~2M players in two months
   through a spoiler-free result grid.
3. **A first 3 minutes that shows the range.** Bronze was always Chrono + Border Hop + Map + Quiz (now fixed: one map, a guest game).

**Warnings:**
- **Run reset to Bronze** works for core gamers, but casual players churn when they lose progress. Suggestion:
  a lost run sends you back to the start of your current level; a "Hardcore" mode keeps today's rule.
- **Too many systems at once** for a newcomer (stars, hearts, runs, unlocks, bosses, Practice, duels). Show hearts only after the first boss.
- **Onboarding before play:** let people answer a question within 15 seconds; ask for the name after round 1.
- **No numbers:** we can't see retention or which questions are unfair. Add anonymous analytics.
- QuizUp (70–80M users) and HQ Trivia died: reach without retention and with high running costs is not a business.

**Benchmarks to aim for:** D1 retention ≥ 30–40%, D7 ≥ 10–15% (top-10% casual games).

## 3. The plan

### Phase 1 (next ~2 weeks): first impressions and the daily loop
1. ~~Fair content and varied games~~ (done above; region-tag audit continues).
2. **Between-game summary:** after each Arcade game, the map zooms in, your token moves on, stars stamp onto the node,
   "2 games to Professor Hoot", a boss taunt, big "Next game" button.
3. **Quizora Daily:** 5 rounds, the same for everyone each day (no sound), streak counter, spoiler-free share grid
   plus a "beat me" link.
4. **Analytics:** anonymous device id; round results per question, shares, duels created/accepted.
5. **Onboarding:** play first, name after.

### Phase 2 (weeks 3–8): the map, friends, habit
1. **Treasure-map home:** per level a path of 4 game nodes, then the boss lair; your token on the next node;
   beaten levels stamped; boss silhouette ahead. Trail animation when you move on.
2. Nodes instead of a star bar: each node needs 1 star to pass, 3 stars for perfectionists.
3. Softer run reset (back to the start of the level) plus an optional Hardcore mode.
4. Rematch button, friends from duels, weekly friends league, push notifications ("your turn", "streak at risk").
5. Share image in the night-cabinet look; "x% of players got this right".
6. Prune unfair questions by solve rate per language.

### Phase 3 (months 3–6): scale and earn
- Channel tests on web portals (Poki, CrazyGames); Android app (TWA), iOS (Capacitor).
- Quizora+ (about €3/month): daily archive, unlimited hearts, extra packs; cosmetics; rewarded ads only.
- Player-submitted questions with voting; regional packs (US, UK, ES/LatAm, DACH).
- Party / TV mode; "Quizora for teams" for company quiz nights.

## 4. Decisions for you
1. Run reset: keep "back to Bronze", or soften to "back to the start of your level" with a Hardcore option?
2. Treasure map: 4 nodes per level, each a fixed game shown in advance, or a surprise game per node?
3. Daily challenge first, or the treasure map first?
4. Analytics: OK to add anonymous usage tracking? (Today the footer says "No tracking".)
5. Identity: stay with "type a name", or add an optional PIN so progress and friends survive a new phone?
