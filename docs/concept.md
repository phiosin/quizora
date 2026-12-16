# Quizora: UX, animation and sound concept

A concept for talking about **patterns and rules**, not single screens. The game itself is only the proof.
To see and hear everything without playing: open **`#/lab`** (the Studio): boss moves, the mountain, all sounds.

---

## 1. The feeling we want

> *A night-time expedition with friends: you climb a mountain of knowledge, camp by camp, and at the summit
> a slightly smug professor-creature waits for you.*

| Word | Means on screen | Means in sound |
|---|---|---|
| **Warm** | ink lines, wood, candle-gold on deep night blue | marimba, celesta, soft brass; no beeps |
| **Alive** | things breathe and blink while you wait | nothing is silent when something happens |
| **Fair** | the screen never lies or teases; hints are earned | good and bad sounds are equally soft |
| **Rewarding** | big moments are big (stamps, rays, fanfare) | celebration is louder than everything else |

---

## 2. The player's journey (UX skeleton)

```mermaid
flowchart LR
  H[Home: the mountain] --> G1[Camp 1: game]
  G1 --> S1[Between games: you climb a camp]
  S1 --> G2[Camp 2]
  G2 --> S2[Climb]
  S2 --> B{Enough stars?}
  B -- not yet --> G3[Another camp]
  B -- yes --> BF[Boss fight on the summit]
  BF -- won --> NL[Next mountain: Silver]
  BF -- lost --> HL[Lose a heart, back down a camp]
  HL --> G3
```

**Rules**
1. **One place to see progress: the mountain.** Home, the between-game summary and the boss screen all show the
   same mountain, just zoomed differently. No second progress bar anywhere.
2. **Every game ends with a climb.** Stars → you move up. The movement is the reward, the numbers come after.
3. **Never more than one decision per screen.** "Next game" is the big button; settings are a small link.
4. **Rules only on demand.** No rules screens before playing: a "Ready? 3-2-1-Go" instead. Rules live in a small
   rule book (?) on every round.
5. **Teach by showing.** After a round you see the right answer (Border Hop: the fastest route with names). Learning
   is part of the reward, never a punishment.

### The mountain (one per level)

```
                 ☾            ╭─ boss on the summit (glows when summoned)
                  /\  🦉
                 /  \         camps = games played (gold when done, flag = stars)
           ⛺ ~~~~~~ \        trail = curvy, inked as you walk it
          /   ~~~~~~⛺\
         / ⛺~~~~~~    \      climber = you (teal token, hops when moving)
     🌲 /~~~~~~~~~~~⛺  \ 🌲
```

- Bronze, Silver, Gold, Platinum, Diamond = five mountains, each a different colour of rock and a different boss.
- Camps ≈ games you'll probably still need (estimated from your stars). More stars → you skip camps.

---

## 3. Animation concept

### 3.1 The engine (built: `src/lib/anim.ts`)

```mermaid
flowchart LR
  A[SVG drawing<br/>parts named data-part] --> R[Rig = named clips<br/>idle, taunt, hit, gloat, defeated]
  R --> P[Player<br/>plays clips with the browser's own<br/>Web Animations API]
  P --> L[Life layer<br/>random blinks and glances]
  P --> M[Motion helpers<br/>alongPath, inkIn]
```

- **No library, no downloads.** A boss is one SVG (~6 KB of code), animated by the browser. Works on slow internet and
  cheap phones.
- **Rig = the contract.** Every boss has the same five clips; the game only says *"boss.play('hit')"*. A new boss is a
  new drawing plus its keyframes.

### 3.2 Rules (the style)

| Rule | Why |
|---|---|
| Only move `transform` and `opacity` | smooth on any phone |
| Characters: **anticipation → action → overshoot → settle** | feels alive, not robotic |
| UI: ease-out, 150–300 ms; celebrations 0.8–2 s | quick when playing, generous when winning |
| Idle is never still: breathing (3–4 s), random blinks (2–5 s) | the world waits with you |
| One big thing at a time | the eye knows where to look |
| `prefers-reduced-motion` → loops stop, one-shots jump to the end | accessibility |
| Ink style: 3 px dark outline, flat fills, one highlight | consistent hand-drawn look, tiny files |

### 3.3 Boss moods and when they play

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> taunt: fight starts / you're slow
  idle --> hit: you win a round
  idle --> gloat: boss wins a round
  hit --> idle
  gloat --> idle
  taunt --> idle
  idle --> defeated: you win the fight
  defeated --> [*]
```

### 3.4 The motion vocabulary (reuse everywhere)

| Name | Looks like | Used for |
|---|---|---|
| **Stamp** | drops from big and tilted, bounces | stars, "Perfect!", new best |
| **Ink-in** | a line draws itself like a pen | trail, route on the map |
| **Hop** | small up-down bounce | climber moving, chips appearing |
| **Rays** | slow rotating golden rays behind | perfect score, boss defeated |
| **Shake** | quick left-right with squash | wrong answer, boss hit |
| **Card flip** | turn and fade | theme cards, round intro |

---

## 4. Sound concept (built: `src/lib/sound.ts`, listen in `#/lab`)

All sounds are **made in the browser** (no audio files): zero download, works offline. A small engine: notes with
envelopes, instruments made of partials (marimba, bell, brass), filtered noise, a little room reverb, a limiter.

### 4.1 Rules
- **Instruments:** marimba (answers, UI), bells/celesta (stars, magic), soft brass + drum (bosses, triumphs).
- **Meaning:** rising major = good; low soft fall = bad. **Never a buzzer.**
- **Length:** UI < 120 ms, feedback < 400 ms, celebration < 2 s.
- **Loudness ladder:** tick < tap < answer < star < perfect < boss defeated.
- **Streaks climb:** each right answer in a row is one step higher on a pentatonic scale. You *hear* a streak.
- **One sound per moment.** No stacked sounds; the bigger event wins.

### 4.2 The soundboard (30 sounds)

| Group | Sounds |
|---|---|
| Interface | tap, page turn, toggle, veto stamp |
| Answers | right, wrong, streak, clock tick, time up, card drop |
| Rounds | 3-2-1-go, round start, new theme, star, round done, **perfect**, new best |
| Journey | climb a step, unlocked, heart lost, run over |
| Bosses | boss appears, boss gloats, boss stunned, **boss defeated** |
| Duels | someone joined, your turn, their turn, you won, you lost |

**Already wired into the game:** streak sounds in quizzes, time-up, card drop in timelines, star sparkle on the
result list, new-best bells, Perfect fanfare in Border Hop, victory and heart-lost after boss fights.

**Later:** music. One soft looping theme per mountain (also generated, a few KB) and a boss theme. Not yet decided.

---

## 5. What's built now vs. next

| Built (in this change) | Next (needs your OK on the look) |
|---|---|
| Animation engine + Professor Hoot rig (5 moods) | Draw the other 4 bosses with the same rig |
| Mountain with camps, climber, ink trail | Put the mountain on Home and in the between-game summary |
| Sound engine + 30 sounds + Studio page | Boss moods during the fight (hit/gloat per round) |
| Border Hop: neutral guesses, route reveal, Perfect! | 3-2-1-Go before rounds and duels; rule book (?) |
| % of best score per round on the end screen | Live opponent progress, co-op (see backlog) |

## 6. Questions for you
1. **Hoot's look** (see `#/lab`): right direction? More cartoon, or more "storybook ink"?
2. **Mountain:** one mountain per level, or one big mountain with all five levels stacked?
3. **Losing a boss fight:** slide back down a camp (visible) or just lose a heart?
4. **Music:** yes (soft loop per mountain) or only sound effects?
5. **Sounds:** which ones feel wrong when you listen in the Studio?

---

## 7. Bosses and their lairs (round 2, after feedback)

**Bosses are villains, not mascots.** Each one hoards a kind of knowledge and wants to stop you.
Rules for every boss: narrowed glowing eyes in one signature colour, brows pointing down to the nose, a mouth that
sneers and shows teeth, dark rich colours, and a short, nasty line when you arrive, when it wins, when it's hurt
and when it falls. Each has its own babbling voice (no recordings, generated).

| Level | Boss | Lair (the trail) | Hoards | Glow |
|---|---|---|---|---|
| Bronze | **Grimhoot**, barn owl | The Old Barn | maps and dates | amber |
| Silver | **Madame Renard**, fox thief | The Clocktower | every date in history | poison green |
| Gold | **The Maestro**, phantom conductor | The Haunted Opera | pictures and songs | blood red |
| Platinum | **Dr. Octavia**, mad scientist octopus | The Sunken Lab (the trail goes *down*) | patterns | teal |
| Diamond | **Captain Atlas**, pirate bear | The Pirate Ship (up the mast) | coasts and capitals | red |
| Final | **The Grandmaster**, dragon | The Volcano | everything | gold |

**One skeleton, six bodies.** All bosses share the same named parts, so the same moves work for all:
appear (rises out of the dark, aura flares), idle (breathes, glares, glow flickers), talk, taunt (anticipation,
leans in, points), hit (recoil, eyes flicker), gloat (cackles, smug lids), defeated (wobbles, sinks, eyes go out,
hat/crown falls off).

## 8. Trails: every game is a move in a plan

Not a generic path with camps: each lair has a **plan of attack**, and every game you win is one concrete move.

Bronze, the Old Barn: **farm gate → hay bales (the scarecrow watches) → chicken coop roof (don't wake the hens)
→ apple tree branch → barn roof (the weathervane screeches) → hayloft window: Grimhoot.**

Rules:
- Each stop is a real place with its own one-line story, shown when you land there.
- The boss is visible from the start (eyes glowing in the window), so you always know where you're going.
- Your **avatar** (picked once at the start: Pip the mouse, Bristle the hedgehog, Hops the frog, Bandit the raccoon)
  jumps from stop to stop: crouch, arc, land with a squash.
- **Losing is clear:** the boss gloats, a heart breaks, and you're knocked back one stop. Win one more game to climb
  back. Last heart gone: you tumble all the way back to the gate (run over).
- **Winning leads on:** the boss falls, and a segue introduces the next boss and lair (a note from Madame Renard).
- No "back to the start" button: the only way is up.

Next lairs to design in the same way: Clocktower (gears, pendulum, clock face), Opera (orchestra pit, balcony,
chandelier), Sunken Lab (shipwreck, kelp, cave mouth), Pirate Ship (cannons, rigging, crow's nest), Volcano.

### Rules for every lair
- **The level is the place.** No "Bronze: the Old Barn": the lair is called the Old Barn, and its medal is bronze with a red barn in the middle. Silver carries a clock face, Gold an opera stage, Platinum a bubbling flask, Diamond a pirate ship, the final medal a volcano. The medal spins in when you open the lair.
- **Every climb starts with a small scene.** You come in from the bottom along a dotted path (the way you came), then something happens: the farm gate creaks open, you jump into the fountain with a splash.
- **No stop names in the picture.** The caption under the picture says where you are and what happens ("CHICKEN COOP · Quiet. Don't wake the hens.").
- **Moves get wilder with every level, then plateau.**

- **Stars move you, not games.** A game is 4 rounds, each worth 0–3 stars. Every 2 stars is one camp, so 8 stars puts you at the boss's door: a great game jumps several camps at once, a weak one barely moves you. There are no mandatory games.
- **At the door: face the boss now, or play on for power-ups.** Every 2 stars beyond 8 earn one power-up, at most 2, chosen before the fight. Power-ups are fair, never double points: **Second chance** (one wrong answer doesn't count), **Swap** (replace a question you don't like), **50:50** (two wrong answers vanish, only on multiple-choice questions). Power-ups are used up in the fight. Lose, and you're back at the door with your stars (and a heart less): face it again, or play on for new power-ups.

| Level | Lair | How you move |
|---|---|---|
| Bronze | Old Barn | Plain jumps; small things happen at each stop (scarecrow turns, hens murmur, an apple drops, the vane spins) |
| Silver | Clocktower | The fountain shoots you up onto the market stall, you trampoline off the awning (boing, boing, BOING) onto the minute hand, ride it up to midnight while the bell strikes, climb onto the bell |
| Gold → Final | Opera, Lab, Ship, Volcano | More of the same per level (ropes, currents, cannons, lava), but never so much that a move takes longer than about 3 seconds |

## 9. Meeting the boss (round 3)

Reaching the boss is an event, in three beats (~4 s, skippable):
1. **Spotted.** The screen goes dark, a "!" pops over your avatar, the boss's eyes light up far away, blink, and
   come closer while it calls (Grimhoot hoots, Renard yips, the Maestro strikes an organ chord, Octavia bubbles,
   Atlas growls, the dragon roars).
2. **The wipe.** Bars in the boss's colour slash across the screen.
3. **Versus.** The boss slides in from the top in its colour with a name plate and its **level medal**, you slide
   in from below, "VS" slams down with a shake, and the boss trash-talks you. Then **Fight!**
   Coming back after a loss, it greets you differently ("Back again, little one? This time you stay down.").

**Level medals:** every boss wears its level's medal on the chest (Bronze I, Silver II, Gold III, Platinum IV,
Diamond gem, Final: black with a red star), also on the versus name plate.

**Avatars:** 16 climbers with attitude for everyone, no cute pets: Ash (hooded wolf), Corvo (raven), Shade
(panther, bandana), Tusk (boar, helmet), Fin (shark, shades), Snap (croc, cap), Rocco (gorilla), Tank (rhino,
goggles), Vega (eagle, flying goggles), Bruno (bulldog, spiked collar), Rizzo (rat, eye patch), Blaze (tiger,
scar), Rex (raptor), Bolt (robot), Kage (ninja), Vale (knight).

**Barn stops come alive:** landing on the hay bales makes the scarecrow's head turn; on the coop roof the hens burst
up with feathers and clucks; on the apple branch it bends and an apple drops; on the barn roof the weathervane
spins and creaks.

**High score = your best run.** The landing page shows your best roguelike run (level reached, bosses beaten,
stars), plus how the current run is going. Duel records are folded away underneath.
