# Game types: what we have, what could come

## The 14 we have today (and where they unlock)

| Level opens | Game | What you do | Family |
|---|---|---|---|
| Bronze | Old School | classic 4-option questions, theme blocks | questions |
| Bronze | Timeline | drag events into order | history |
| Bronze | Border Hop | connect two countries over land | map |
| Bronze | Map quiz | name or find countries | map |
| Silver | Year guess | slide to the year | history |
| Silver | Which came first? | two events, tap the earlier | history |
| Gold | Image quiz | four pictures, tap the right one | questions |
| Gold | Music quiz | hear a clip, name it (needs sound) | questions |
| Platinum | Odd One Out | which of four doesn't belong | questions |
| Platinum | Cascade | name 1, then 2, … up to 6 answers | lists |
| Diamond | Sudden Death | one wrong answer ends it | questions |
| Diamond | Capitals | capitals of the world | map |
| Final | Blitz | 60 seconds, as many as you can | questions |
| Final | Rivers & US states | the specialist maps | map |

Why it feels repetitive in Bronze: only 4 games are open, and three of the six you meet early (Timeline,
Year guess, Which came first?) use the same pool of historical events.

Already fixed (16 Dec): at most one history game and one map game per trail, guests from the next two levels,
fresh events in Which came first?, last trail's games come up less.

## New game types (proposals, all fit our data or need little new data)

| # | Game | What you do | Why it's fun | Data |
|---|---|---|---|---|
| 1 | **Higher or Lower** | which is bigger: population, height, year, price | fast, chain-able, "one more" feeling | numbers we partly have (countries) |
| 2 | **Close Call** (estimation) | type a number: how tall is the Eiffel Tower? closest wins | great in duels and co-op | new list of ~300 facts |
| 3 | **Who am I?** | clues get easier one by one; answer early for more points | tension, rewards knowledge | new, ~150 people/things |
| 4 | **Pairs** | match 4 pairs (inventor–invention, country–flag, film–director) | tactile, no typing | from existing trivia |
| 5 | **Flags** | four flags, tap the right one (or name it) | everyone loves flags | flag pictures are free |
| 6 | **Zoom** | a picture zoomed in, slowly zooms out: what is it? | visual, funny | our image quiz pictures |
| 7 | **True or False** | rapid statements, swipe left or right | super quick, good filler | from existing trivia |
| 8 | **Finish the Quote** | famous lines, pick the ending | broad audience | new, ~150 quotes |

## How unlocking could work (pick one)

- **A. Keep levels, add types:** each boss unlocks 1–2 new types as now, but with 8 more types every level has
  more to mix. Simple, keeps the "new toy after a boss" moment.
- **B. Big pool from the start, bosses add one each:** start with about 8 types (all the light ones), every boss
  unlocks one special type (Music, Sudden Death, Blitz…). Variety from minute one, still a reward per boss.
  (Recommended.)
- **C. No unlocking:** everything open; bosses give medals only. Most variety, least sense of progress.

## Multiplayer (needs a change in the shared database, so it waits for your OK)

- **Duels in sync:** both see the same question at the same time; after answering you wait for the other player,
  a small sound tells you they've answered, then the next question comes for both.
- **Co-op against a boss:** two players, same questions at the same time, a question counts if either of you gets
  it right; the boss race shows "you two" against the boss.

Both need a live channel between the two phones (Supabase Realtime) and a few new columns for the shared game.
