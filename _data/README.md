# `_data/` — build-time source data (never published)

Files here are **human-edited source data**. Jekyll auto-loads `.csv`, `.yml`,
and `.json` files in this folder into `site.data.*` at build time. **Nothing
here is copied into `_site/` or downloadable from the live site.**

| Path | Role |
|---|---|
| `navigation.yml` | Header menu items (`site.data.navigation` → `_includes/header.html`) |
| `clues.csv` | Master clue database (`site.data.clues` → `assets/data/clues.json`) |
| `indicators/*.yml` | Wordplay indicator lists (`site.data.indicators.*` → `assets/data/indicators.json`) |
| `vocab_test/` | Vocab test parameters (`params.yml`), UI copy (`text.yml`), and word-list rounds (`rounds/*.yml`) → `assets/data/vocab-test-*.json` |
| `external_dictionary/` | Git submodule (`AndrewSlattery/Boralverse`). Skipped by Jekyll's `DataReader` via `_plugins/skip_external_data.rb`; read directly by `_plugins/dictionary_generator.rb` and `_plugins/boralverse_wiki_generator.rb`. |

Do **not** put browser-facing files (CSS, JS, images, fetched JSON) here — those
belong in `assets/`.

See [`/README.md`](../README.md) for the full repository layout and build pipeline.
