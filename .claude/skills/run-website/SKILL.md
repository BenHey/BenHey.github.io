---
name: run-website
description: Build, run, preview, and screenshot this Jekyll personal website (benhey.github.io). Use when asked to start or serve the site locally, preview drafts, build it for production, check for broken links, take screenshots (desktop, dark mode, mobile), or verify a content/CSS/layout change renders.
---

A plain Jekyll 4.3 static site (no Node, no plugins). Serve it with `bundle exec jekyll serve`, then drive it with the
dependency-free headless-Chrome driver `.claude/skills/run-website/driver.mjs`, which takes screenshots and
checks status codes, JS errors, failed asset loads, horizontal overflow and the dark-mode toggle.

All paths are relative to the repo root (the directory holding `_config.yml`). Verified on macOS (arm64)
with Homebrew. CI (`.github/workflows/deploy.yml`) uses Ruby 3.3 on ubuntu-latest.

## Prerequisites

The macOS system Ruby (2.6) is too old. Install Ruby 3.3 (keg-only, so it won't replace system Ruby) and put it first on PATH
**in every shell** that runs `bundle`:

```bash
brew install ruby@3.3
export PATH="/opt/homebrew/opt/ruby@3.3/bin:$PATH"
gem install bundler:2.4.22          # version pinned in Gemfile.lock
```

The driver needs Node >= 22 (it uses the built-in `WebSocket`; verified on v26) and Google Chrome at
`/Applications/Google Chrome.app` (to use another binary, set `CHROME=/path/to/chrome`).

## Setup

```bash
bundle config set --local path vendor/bundle   # gems stay in the repo (vendor/ and .bundle/ are gitignored)
bundle install
```

## Run (agent path)

Start the server in the background, wait until it responds, then run the driver:

```bash
export PATH="/opt/homebrew/opt/ruby@3.3/bin:$PATH"
bundle exec jekyll serve --livereload > "$TMPDIR/jekyll.log" 2>&1 &
for i in $(seq 1 60); do curl -sf -o /dev/null http://127.0.0.1:4000/ && break; perl -e 'select(undef,undef,undef,0.5)'; done

node .claude/skills/run-website/driver.mjs --out "$TMPDIR/website-shots"
```

By default the driver visits `/`, `/blog/`, `/news/`, `/news/announcement_1/` and `/does-not-exist/` (which should return 404).
Pass your own paths to check only those pages, e.g. the page your change touches:

```bash
node .claude/skills/run-website/driver.mjs / --out "$TMPDIR/website-shots"
```

| flag | meaning |
|---|---|
| `path ...` | pages to visit (default list above) |
| `--out DIR` | screenshot directory (default `$TMPDIR/website-shots`) |
| `--base URL` | server root (default `http://127.0.0.1:4000`) |
| `--full` | full-height screenshots (default caps at 2000px so they stay readable) |

For each page it saves `<slug>--desktop-light.png`, `<slug>--desktop-dark.png` and `<slug>--mobile-light.png` (390px).
On `/` it also clicks `.theme-toggle` and saves `home--toggled-dark.png`. One line per page and view, `ok`/`FAIL`;
the exit code is 1 on any failure. **Open the PNGs and look at them.**

Expected output today: every row `ok`, no warnings. (A `~ warning` about `/favicon.ico` means the `<link rel="icon">` tags in `_layouts/default.html` were lost.)

**Broken-link check** (production build into a temp dir, then compares every root-relative href/src with the files built):

```bash
B="$TMPDIR/website-prod"
JEKYLL_ENV=production bundle exec jekyll build --trace -d "$B"
grep -rhoE '(href|src)="/[^"#?]*' "$B" --include='*.html' | sed -E 's/^(href|src)="//' | sort -u \
  | while read u; do f="$B$u"; [ -e "$f" ] || [ -e "$f/index.html" ] || echo "BROKEN $u"; done
```

Ten PDFs are known to be missing (`arxiv_cor`, `cor20230913`, `fipla`, `IDM_slide`, `IDM` ×2, `poster_electronic`,
`presentation_causality_group_20231011`, `causality_in_practice_2023_06_12_part_{1,2}`). See `MIGRATION.md`.
Anything else listed is new.

**Drafts:** serve on another port with its own destination, so it doesn't overwrite `_site/` of the main server:

```bash
bundle exec jekyll serve --drafts --port 4001 -d "$TMPDIR/website-drafts" > "$TMPDIR/jekyll-drafts.log" 2>&1 &
# _drafts/my-first-article.md -> http://127.0.0.1:4001/blog/2026/my-first-article/
```

**Stop** (kill by port; `$!` is not reliable here):

```bash
lsof -ti:4000 -sTCP:LISTEN | xargs kill
```

## Run (human path)

```bash
export PATH="/opt/homebrew/opt/ruby@3.3/bin:$PATH"
bundle exec jekyll serve --livereload   # open http://127.0.0.1:4000, edits auto-reload; Ctrl-C to stop
```

## Test

There is no test suite. The checks are the driver plus the broken-link check above, and CI only runs
`JEKYLL_ENV=production bundle exec jekyll build --trace`.

## Gotchas

- **Headless Chrome on macOS won't make a viewport narrower than 500px.** `chrome --headless --window-size=390,...`
  lays the page out at 500px and crops the PNG to 390px, so the site *looks* like it overflows on mobile when it doesn't.
  The driver avoids this with CDP `Emulation.setDeviceMetricsOverride` (true 390px). Don't use `--screenshot` for mobile checks.
- **Dark mode has two sources:** the OS `prefers-color-scheme` and a `data-theme` attribute stored in `localStorage`
  by the toggle (`assets/js/theme.js`). The driver emulates the media feature for the "dark" view and clears
  `localStorage.theme` after testing the toggle, so one view doesn't carry over to the next.
- **The toggle button starts `hidden`.** theme.js unhides it on DOMContentLoaded, and if it's missing, JS failed.
- **`jekyll serve` writes to `_site/` in the repo.** A second server (drafts) with the same destination will fight it, so use `-d`.
- **Very tall full-page PNGs** (the homepage at 390px is about 9000px) are unreadable when downscaled for viewing, so the cap is on by default.

## Troubleshooting

- **`Could not find 'bundler' (2.4.22) required by your Gemfile.lock` from `/usr/bin/bundle`**: you're on system Ruby 2.6.
  Run the `export PATH=...ruby@3.3...` line (and `gem install bundler:2.4.22` once).
- **`zsh: no matches found: --include=*.html`**: zsh expands the glob. Quote it (`--include='*.html'`), as above.
- **Driver: `Chrome did not expose a DevTools page`**: Chrome isn't at the default path. Set `CHROME=`.
