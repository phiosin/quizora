# Image quiz questions

One JSON file per theme: `scripts/images/<theme>.json` (arts, football, gaming, geography, health, history,
mint, politics, pop, sport). Built into `public/data/images.json` by `npm run data:images`.

The player sees a short question and 4 pictures, and taps the right one. Pictures carry no words, so every
question works in all three languages.

```json
[
  {
    "id": "geo-alhambra",
    "diff": 1,
    "q": { "en": "Which one is the Alhambra?", "de": "Welches Bild zeigt die Alhambra?", "es": "¿Cuál es la Alhambra?" },
    "opts": [
      { "wiki": "Alhambra" },
      { "wiki": "Mosque–Cathedral of Córdoba" },
      { "wiki": "Alcázar of Seville" },
      { "wiki": "Taj Mahal" }
    ]
  }
]
```

- `opts[0]` is ALWAYS the right answer (the app shuffles). Exactly 4 options, all of the SAME kind:
  - `{ "wiki": "Title" }`: photo. The exact English Wikipedia article title; the build uses the article's lead
    image (free licence) and the app credits it by linking the article. Add `"svgOk": true` only when the lead
    image is an SVG that is a plain picture (SVG lead images are usually maps, logos or diagrams and are skipped).
  - `{ "svg": "<svg …>…</svg>" }`: our own sketch, on one line.
  - `{ "formula": "U = R · I" }`: shown as a formula card. Use Unicode math (·, ², √, π, Δ, →, H₂O).
- `diff`: 1 easy (distractors clearly different), 2 medium, 3 hard (distractors look alike).
- `id` unique across all files; `q.en`, `q.de`, `q.es` all required.

## Sketch style

All sketches look alike:

- Root: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none" stroke="currentColor"
  stroke-width="3" stroke-linecap="round" stroke-linejoin="round">`.
- No text, letters or digits inside. No fixed colours: `currentColor`, plus at most one accent through
  `fill="var(--accent)"` or `stroke="var(--accent)"` for the highlighted part.
- No `<script>`, `on*` attributes, `href`, `<image>` or `<use>`. Keep each under about 1.5 KB.

The build checks these rules and refuses the file otherwise. It also writes `scripts/images/preview.html`
(not deployed): every sketch and formula question in a grid, right answer outlined in green. Open it in a
browser and look at new sketches before committing.

## What makes a good question

- Photos for things a sketch can't show: landmarks, buildings, paintings, sculptures, historical people,
  animals and plants, specific machines. Sketches for shapes, graphs, symbols, lab gear, fields and courts,
  game pieces. Formulas for laws and chemical formulas.
- Avoid: pictures with the answer written in them (logos, covers, posters, labelled maps or diagrams), living
  people as the subject, articles whose lead image is a map or a group photo, near-duplicate questions.
- Distractors must be clearly wrong, but for diff 3 they should look similar.

## Build output

`public/data/images.json` is a compact array:

```json
{ "id": "…", "th": "geography", "diff": 1, "q": { "en": "…", "de": "…", "es": "…" },
  "a": [ { "img": "https://upload.wikimedia.org/…", "wiki": "Alhambra" }, … ] }
```

`a[0]` is the right answer. An entry is `{ img, wiki }`, `{ svg }` or `{ formula }`. A photo question is
skipped (with a warning) if any of its 4 articles has no usable lead image; replace the title and re-run.
`node scripts/build-images.mjs --list` prints the image file chosen for every photo, for spot checks.
