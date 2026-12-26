# jackhkeynes.co.uk — Site Layout & Architecture

This repository holds the [Jekyll](https://jekyllrb.com/) source for **jackhkeynes.co.uk** (cryptic crosswords, the Boralverse alternate-history setting and Borlish dictionary, poetry & translations, D&D homebrew, and small interactive web tools).

---

## Directory map

```text
jackhkeynes-website/
├── index.md                 Home page (/)
├── 404.html                 Custom 404 page
├── _config.yml              Jekyll configuration, permalinks, collections, and build exclusions
├── CNAME                    GitHub Pages custom domain (jackhkeynes.co.uk)
├── published-posts.txt      Build manifest read by GitHub Actions to detect due scheduled posts
├── serve-and-deploy.bat     Windows helper: pull Boralverse submodule, build, commit, and push
├── Gemfile / Gemfile.lock   Ruby & Jekyll dependencies
├── package.json / lock      Node devDependencies (Jest) for JavaScript unit tests
│
├── pages/                   All standalone site pages (grouped by topic; URLs set via permalink:)
│   ├── boralverse/          /boralverse/, /boralverse/borlish-dictionary/, /boralverse/wiki/
│   ├── cryptics/            /cryptics/, /cryptics/bluejacket/, /cryptics/database/, /cryptics/indicators/
│   ├── dnd/                 /dnd/ and /dnd/homebrew/*
│   ├── poetry/              /beowulf/, /invictus/, /scarborough-fair/, /short-poems/ (+ .txt sources)
│   ├── scattered-stars/     /scattered-stars/clock/ (unlisted metric clock)
│   └── vocab-test/          /vocab-test/
│
├── _posts/                  Keynesian Cryptics blog posts (/cryptics/:year/:month/:title)
├── _bluejacket/             Collection: Independent / Bluejacket puzzles (/cryptics/bluejacket/:title/)
│
├── _data/                   BUILD-TIME source data you edit (never published directly)
│   ├── navigation.yml       Header navigation links
│   ├── clues.csv            Master clue archive (source for Clue Database)
│   ├── indicators/          Wordplay indicator lists (*.yml)
│   ├── vocab_test/          Vocab test model params, UI copy, and word-list rounds
│   └── external_dictionary/ Git submodule (AndrewSlattery/Boralverse) — read by Ruby plugins
│
├── assets/                  RUNTIME files served directly to the browser (/assets/...)
│   ├── main.scss            Main stylesheet entry point (compiles to /assets/main.css)
│   ├── css/                 Page-specific standalone stylesheets (database.scss -> database.css)
│   ├── js/                  Client-side JavaScript apps & puzzle players
│   ├── data/                Liquid templates compiled into JSON at build time (clues, indicators, search, vocab test)
│   ├── boralverse/          Plugin-generated JSON built from the Boralverse submodule (dictionary & wiki)
│   ├── ipuz/                Crossword .ipuz files, one subfolder per series
│   ├── parses/              Plain-text clue parses (.txt), plus MyCrossword/ parses
│   └── attachments/         Downloadable non-ipuz puzzle files (Packing Crates spreadsheets & images)
│
├── _layouts/                Page templates (post, page, bluejacket-post, homebrew)
├── _includes/               Reusable HTML/Liquid partials (and Minima head/header/footer overrides)
├── _sass/                   SCSS partials imported by assets/main.scss and assets/css/database.scss
├── _plugins/                Custom Ruby build plugins
├── tests/                   Unit tests (Jest for JS, Minitest for Ruby)
└── .github/                 GitHub Actions workflow & scheduled-post check script
```

Build outputs (`_site/`, `.jekyll-cache/`, `.sass-cache/`, `node_modules/`, `vendor/`) are git-ignored. Repo-only files (`README.md`, `tests/`, `package.json`, `serve-and-deploy.bat`, raw poem `.txt` files, etc.) are excluded from `_site/` via `exclude:` in `_config.yml`.

---

## Why `_data/` and `assets/` are separate (and cannot be merged)

Both folders contain files that look like "data", which makes it tempting to merge them — but in Jekyll they have **opposite roles** and form two ends of a **build pipeline**:

```text
_data/   ──►   Jekyll build (Liquid / Ruby plugins)   ──►   assets/   ──►   Browser
(source you edit; never published)                          (served at /assets/...; fetched by JS)
```

| Folder | Jekyll mechanism | Published to web? | What belongs here |
|---|---|---|---|
| `_data/` | **Reserved Jekyll folder.** Auto-loaded into `site.data.*` at build time (`.csv`, `.yml`, `.json`). | **No** — never copied to `_site/`. | Human-edited source data: `navigation.yml`, `clues.csv`, `indicators/*.yml`, `vocab_test/*`, plus the `external_dictionary/` submodule. |
| `assets/` | Normal site folder. Copied (or compiled, for `.scss` and front-matter templates) into `_site/assets/`. | **Yes** — downloadable at `jackhkeynes.co.uk/assets/...`. | Anything the browser loads at runtime: CSS, JS, `.ipuz` grids, `.txt` parses, attachments, and generated JSON. |

Merging them breaks the site in either direction:
- Moving `_data/` into `assets/` stops Jekyll populating `site.data`, breaking the nav bar, clue database, indicators app, and vocab test (and exposing raw source files).
- Moving `assets/` into `_data/` stops the browser from fetching JS, CSS, puzzles, parses, and JSON.

### Two kinds of generated JSON inside `assets/`

1. **`assets/data/*.json` (Liquid templates — tiny source files):**
   These files have YAML front matter (`---`) and Liquid tags, so Jekyll compiles them into full JSON in `_site/assets/data/` on every build. **Never hand-edit their built output; edit `_data/` instead:**
   - `assets/data/clues.json` ← `_data/clues.csv`
   - `assets/data/indicators.json` ← `_data/indicators/*.yml`
   - `assets/data/vocab-test-data.json` ← `_data/vocab_test/params.yml` + `_data/vocab_test/rounds/*.yml`
   - `assets/data/vocab-test-text.json` ← `_data/vocab_test/text.yml`
   - `assets/data/search.json` ← `site.posts` (powers the search bar on `/cryptics/`)

2. **`assets/boralverse/*.json` (Ruby plugin output — cached on disk):**
   Generated from the `_data/external_dictionary/` git submodule by `_plugins/dictionary_generator.rb` and `_plugins/boralverse_wiki_generator.rb` (with mtime caching so rebuilds stay fast):
   - `assets/boralverse/borlish-dictionary.json` ← `_data/external_dictionary/Languages/Borlish/Lexicon/Borlish.db`
   - `assets/boralverse/boralverse-wiki.json` ← `_data/external_dictionary/Vault/**/*.md`

   Because `_data/external_dictionary/` is a full external repository containing non-Jekyll YAML/TSV/JSON files, `_plugins/skip_external_data.rb` tells Jekyll's default `DataReader` to skip it while allowing the two Ruby plugins above to read it directly.

---

## How each section works

### Pages (`pages/`) & URLs
Every standalone page lives under `pages/` grouped by topic, and declares an explicit `permalink:` in its front matter. That keeps the repository root clean without changing any public URL:

- **Boralverse** (`pages/boralverse/`): overview with Word of the Day (`word-of-day.js`), interactive Borlish dictionary (`dictionary.js`), and Obsidian-sourced wiki (`boralverse-wiki.js`).
- **Cryptics** (`pages/cryptics/`): main Keynesian Cryptics blog index (`index.md` using Minima's `home` layout + `search.js`), Bluejacket archive (`bluejacket.md`), searchable Clue Database (`database.md` + `database.js` + standalone `assets/css/database.scss`), and Cryptic Indicators app (`indicators.md` + `indicators-app.js`).
- **D&D Homebrew** (`pages/dnd/`): index plus pages in `homebrew/` using `_layouts/homebrew.html`. Any page with `homebrew: true` in front matter automatically appears on `/dnd/` and in the `_includes/homebrew-nav.html` footer links.
- **Poetry & Translations** (`pages/poetry/`): `beowulf/`, `invictus/`, `scarborough-fair/`, and `short-poems/`. Each page pulls plain `.txt` stanza files via `{% include_relative ... %}` and formats them with `_includes/beowulf-part.html`, `_includes/poem-parallel.html`, or `_includes/poem.html` (backed by `_plugins/beowulf_filters.rb`). Raw `.txt` files are excluded from `_site/` so only the rendered HTML is published.
- **Vocab Test** (`pages/vocab-test/`): interactive 50-question vocabulary size estimator (`vocab-test.js`) fed by `_data/vocab_test/`. (`obscurantist_ii.yml` and `recondite.yml` in `_data/vocab_test/rounds/` are reserve calibration bands not currently included in the 5-round list in `assets/data/vocab-test-data.json`.)
- **Scattered Stars** (`pages/scattered-stars/clock.md`): unlisted metric-time clock at `/scattered-stars/clock/` (`zigzag-clock.js`).

### Crosswords (`_posts/`, `_bluejacket/`, `assets/ipuz/`, `assets/parses/`, `assets/attachments/`)
- **Posts** live in `_posts/` and render with `_layouts/post.html` (puzzle embed, prev/next nav, year archives, and archived comments separated by `<!-- archived-comments -->`).
- **Bluejacket puzzles** live in `_bluejacket/` (`01.md` … `13.md`) and default to `_layouts/bluejacket-post.html` via `_config.yml`.
- **Puzzle widgets** are selected automatically by `_includes/puzzle-embed.html` from front matter:
  - `puzzle_number` → standard blocked grid (`crossword.js`)
  - `bar_puzzle_number` → barred grid (`barred-crossword.js`)
  - `az_puzzle_number` / `za_puzzle_number` → A–Z / Z–A jigsaw (`az-jigsaw-crossword.js`)
  - `spiral_puzzle_number` → spiral grid (`spiral-puzzle.js`, prefixes `"Spiral "`)
- **Series routing for `.ipuz` files:** Posts specify only the bare puzzle name (e.g. `137`, `Spiral 3`, `Independent - 04 - Bluejacket`). `puzzleFolder()` in `assets/js/crossword-core.js` maps that name to its subfolder under `assets/ipuz/` (`cryptic/`, `bluejacket/`, `general-knowledge/`, `spiral/`, `outtakes/`, `collab/`, or fallback `other/`). See [`assets/README.md`](assets/README.md) for the exact naming table.
- **Parses** live in `assets/parses/<puzzle_name>.txt` and are auto-detected by `crossword-core.js` (and linked from posts). `assets/parses/MyCrossword/` holds parses hosted for external puzzles on MyCrossword.
- **Attachments** (`assets/attachments/`) holds downloadable images and spreadsheets (`.png`, `.ods`, `.xlsx`) for non-ipuz puzzles such as Packing Crates.

### Stylesheets (`_sass/`, `assets/main.scss`, `assets/css/`)
- Shared colour tokens live in `_sass/_variables.scss`.
- All main site partials (`_sass/_*.scss`) are imported into `assets/main.scss`, which compiles to `/assets/main.css`.
- The Clue Database styles live directly in `assets/css/database.scss` (importing `_sass/_variables.scss`, compiling to `/assets/css/database.css`) so they can load *after* the external DataTables stylesheet on `/cryptics/database/`.

---

## Quick guide: "Where do I put a new file?"

| What you are adding / editing | Where it goes |
|---|---|
| New Keynesian Cryptics puzzle | Post in `_posts/YYYY-MM-DD-<slug>.md`, `.ipuz` in the matching `assets/ipuz/<series>/` folder, optional parses in `assets/parses/<name>.txt`, clues appended to `_data/clues.csv`. |
| New Bluejacket puzzle | Entry in `_bluejacket/<NN>.md`, `.ipuz` in `assets/ipuz/bluejacket/Independent - <NN> - Bluejacket.ipuz`. |
| New non-ipuz puzzle attachment | `assets/attachments/` (referenced from its post). |
| Edit clues, indicators, nav menu, or vocab test copy/words | `_data/clues.csv`, `_data/indicators/*.yml`, `_data/navigation.yml`, or `_data/vocab_test/*`. |
| New browser-fetched JSON generated from `_data/` | Liquid template in `assets/data/<name>.json`. |
| New standalone page | Under `pages/<section>/` with an explicit `permalink:` in front matter. |
| New poem or Beowulf part | Under `pages/poetry/<work>/` alongside its `.txt` stanza files. |
| New D&D homebrew page | `pages/dnd/homebrew/<slug>.md` with `layout: homebrew` and `homebrew: true`. |
| New CSS or JS | Partial in `_sass/_<name>.scss` (imported in `assets/main.scss`), script in `assets/js/<name>.js`. |

---

## Building, testing, and deploying

- **Local preview:** `bundle exec jekyll serve` (configured in `.claude/launch.json` on port 4000).
- **One-off build:** `bundle exec jekyll build`
- **Ruby tests:** `ruby tests/test_dictionary_generator.rb`
- **JavaScript tests:** `npm test` (runs Jest across `tests/*.test.js`)
- **Windows publish helper:** `serve-and-deploy.bat` updates `_data/external_dictionary/`, runs `bundle exec jekyll build`, commits, and pushes to `main`.
- **Automatic deployment & scheduled posts:** `.github/workflows/jekyll.yml` builds and deploys to GitHub Pages on every push to `main`. Future-dated posts are held back by Jekyll until their date passes; an hourly workflow runs `.github/scripts/posts-due.sh` against the live `/published-posts.txt` and triggers a rebuild only when a scheduled post has come due. `_plugins/hold_back_clues.rb` likewise keeps a scheduled grid's clues out of the clue database until its post is published.
