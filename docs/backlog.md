# Quizora backlog

Sorted from the owner's notes (16 Dec 2026). "Now" is being worked on; "Next" and "Later" wait.

## Now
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
