# Cascade question sets

One JSON file per theme: `scripts/cascade/<theme>.json` (theme slugs: history, health, mint, politics,
football, gaming, geography, pop, sport, arts). Built into `public/data/cascade.json` by `npm run data:cascade`.

In a Cascade round the player answers 6 steps: step 1 asks for 1 answer, step 2 for 2 answers … step 6 for 6.
Each step uses one set: "Name 3: countries bordering Italy". The player types answers; any answer in the set counts.

```json
[
  {
    "id": "italy-neighbours",
    "diff": 1,
    "q": { "en": "Countries bordering Italy", "de": "Nachbarländer Italiens", "es": "Países que limitan con Italia" },
    "a": [
      ["France", "Frankreich", "Francia"],
      ["Switzerland", "Schweiz", "Suiza", "Swiss"],
      ["Austria", "Österreich", "Austria"],
      ["Slovenia", "Slowenien", "Eslovenia"],
      ["San Marino", "San Marino", "San Marino"],
      ["Vatican City", "Vatikanstadt", "Ciudad del Vaticano", "Vatican", "Vatikan", "Vaticano"]
    ]
  }
]
```

- `q`: a noun phrase (no "Name …", no number): the app shows "Name 3: <q>".
- `a`: every valid answer. Each answer: `[english, german, spanish, ...extra accepted spellings]`.
  The list must be COMPLETE (every answer a player could reasonably type that is correct), or at least cover
  everything well known. Prefer closed sets.
- `diff`: 1 easy, 2 medium, 3 hard (how hard it is to come up with answers).
- A set with fewer than 6 answers is only used for the lower steps.
