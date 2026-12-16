# Quizora backlog

Sorted from the owner's notes (16 Dec 2026). "Now" is being worked on; "Next" and "Later" wait.

## Now (owner's notes, round 2, 16 Dec 2026), in this order
1. **Menu**: Home → **Single player** or **Two players**. Then the same three modes for both:
   - **Adventure** (the lairs and bosses; was "Journey"). Solo, or **co-op** (two players against the boss).
   - **Arcade**: a set of 4 random games from the whole pool. Solo, co-op or PvP.
   - **Practice**. Solo, co-op or PvP.
   - Co-op scoring: if one of you is right, you get the points; both right = a small bonus; nobody = nothing.
2. **Unlocking B**: every game type is open from the start. Each boss has its **special game** in the fight
   (Blitz cut to 45 s, Cascade, Zoom, True or False, Higher or Lower, …). Special games still turn up elsewhere,
   just less often.
3. **New game types** (all 8 proposals): Higher or Lower, Close Call, Who am I?, Pairs, Flags, Zoom, True or False,
   Finish the Quote; plus **Logos** (companies) and **Rank it** (like Timeline but by value, e.g. which food has the
   most protein / calories / vitamin C / iron; 5 items). Families: maps, Border Hop, capitals and flags = geography.
4. **Review mode** (for the owner): pick a category or game type, play the questions, after each one
   keep / remove + an optional note (e.g. "image doesn't fit"). Feedback collected for refining the question banks.
5. **Duels in sync** (multiplayer): same question at the same time, wait for the other player, a sound when they've
   answered. If you're done first, **watch the other player** like a screen share, then both press Continue.
   Co-op (1) uses the same sync.

## Done (owner's play-test notes, 16 Dec 2026, worked through in this order)
1. **One round = one stop.** Each round moves you exactly one stop (never two). After 4 rounds you're at the boss's door.
   - If the 4 rounds were too weak (under 4 stars on this trail), a **bonus round is mandatory** before the boss.
   - Otherwise one optional bonus round: 80 % or more of its best score earns **one power-up** you pick for the boss.
     Or face the boss straight away.
2. **One phone screen, no scrolling** in the Arcade. After each round: the round's summary, fade to the lair, the hop,
   then a **Ready** button for the next round. Screens take over with fades, no long scroll pages.
3. **Boss fight without the boat race.** The boats stay for duels only. Against a boss: a short lair-themed race
   (e.g. a tractor against the owl) with the points, then the boss reacts: **gloats** when ahead, **hurt** when
   behind, **defeated** at the end. The boss talks after every round.
4. **Category flash bug** in the classic quiz: space is added above the question while the category shows, then
   everything jumps back (mis-taps). The flash covers the screen, is slightly faster, and nothing underneath moves.
   Movement on screen happens one thing after another, never while you could tap.
5. **Rename the classic quiz** to something with character (not "Trivia").
6. **Remove theme and veto from the Arcade**; they stay in duels (PvP).
7. **More variety**: duplicate questions (again), too much Timeline and Which came first?. List the game types,
   propose new ones, rethink unlocking (each boss unlocks one new type? one big pool?). Rarely play the same type twice.
8. **Co-op mode**: two players get the same questions and play together against a boss; a question counts if
   either of you gets it right. At the same time.
9. **Duels in sync**: each question at the same time; you wait for the other player before the next one, and a
   small sound tells you the other player has answered (so the next question never surprises you).
   Items 8 and 9 need a change in the shared database: ask the owner before touching it.

## Earlier notes
### 1. Concept first, then details
- A detailed **UX concept**, **animation concept** and **sound concept**, talked through in diagrams and
  rules (style, patterns), not screen by screen. Per-item details only at the very end.
- The game is the proof, not the place where we discuss.

### 2. Tools for a production-grade feel
- **Animation engine**: small, no heavy downloads, works on slow internet. Drawn in our own style.
- **Animated bosses**: idle (breathing, blinking), taunt, reacting to your score, defeated.
  Today's portraits are too simple.
- **Progression as a mountain**: you climb a winding path, the boss waits at the summit.
  Not a straight line with a small owl on the right.
- **Sounds**: a full sound set (right, wrong, streak, perfect, boss, countdown, unlocks…),
  and a **soundboard** to listen to all of them and talk about them.

### 3. Small game changes
- **End of game**: percentage of the best possible score **for each round**, not only the total.
- **Border Hop**:
  - Guessed countries in one neutral colour (blue), no yellow "not on the fastest route" hint.
  - At the end, show the fastest route briefly, with names, so you learn countries you didn't think of
    (e.g. Bolivia). Learning for later levels.
  - A perfect route gets a "Perfect!" pop-up with a victory sound.

## Next: lairs into the real game
- The trails (Old Barn, Clocktower, Haunted Opera, then Sunken Lab, Pirate Ship, Volcano) replace the mountain in Arcade.
- **Stars move you**: camp = stars ÷ 2, 8 stars = at the boss's door (today the boss unlocks after the game that
  reaches 8 stars, so this is mostly how it is shown).
- **Power-ups**: every 2 stars beyond 8 earn one (max 2), picked at the door. Second chance, Swap, 50:50 have to
  work inside the boss rounds (50:50 only on multiple choice). Saved in the journey, used up in the fight.
- The encounter (spotted, slash, versus), the medal close-up and the **trophy case** after a win, with the case
  also on the home screen.
- Boss names in the game move to the new ones (Grimhoot, Madame Renard…), the old faces to the new rigs.

## Next: multiplayer
- **Live progress of the other player** in duels: which round and which question they're on,
  so you know whether to wait or go on (today: "hasn't played round X yet" even when they're on its last question).
- **Start together**: both players start the duel at the same time.
- **Joining a lobby**: no big rules screen. "Ready?" then a 3-2-1 countdown with a sound, then straight into
  the first round (or the round overview). Rules move to a small **rule book** in a menu, for anyone who's confused.

## Later
- **Co-op mode**: play together, not against each other (shared score, see where the other one is).
- Everything in the growth plan (`docs/growth-plan.md`): daily challenge, share grid, treasure map home,
  friends league, analytics, softer run reset.
