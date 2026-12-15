# Odd One Out questions

One JSON file per theme: `scripts/odd/<theme>.json` (history, health, mint, politics, football, gaming,
geography, pop, sport, arts). Built into `public/data/odd.json` by `npm run data:odd`.

The player sees four things and taps the one that doesn't belong. Afterwards the reason is shown.

```json
[
  {
    "id": "geography-odd-landlocked",
    "diff": 1,
    "items": [
      { "en": "Portugal", "de": "Portugal", "es": "Portugal" },
      { "en": "Austria", "de": "Österreich", "es": "Austria" },
      { "en": "Switzerland", "de": "Schweiz", "es": "Suiza" },
      { "en": "Hungary", "de": "Ungarn", "es": "Hungría" }
    ],
    "why": {
      "en": "Portugal has a coast; the others are landlocked.",
      "de": "Portugal hat eine Küste, die anderen sind Binnenländer.",
      "es": "Portugal tiene costa; los demás no tienen salida al mar."
    }
  }
]
```

- `items[0]` is ALWAYS the odd one (the app shuffles). Exactly 4 items, short (1–4 words).
- The rule must be unambiguous: exactly one item breaks it, and no other obvious rule makes a different item the odd one.
- `hint` (optional): what the three have in common, in a few words ("Currency", "Ballon d'Or"). It fades in
  halfway through the clock, for rules that are hard to spot. Give it to every membership or fact-list question.
- `why`: one short sentence naming the shared trait and why the odd one is different.
- `diff`: 1 easy, 2 medium, 3 hard.
