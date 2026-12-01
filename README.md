# Benjamin Heymann — personal website

A small Jekyll website with Markdown content, a custom responsive stylesheet, dark mode, and a blog. No al-folio, Node.js, Python, ImageMagick, analytics, external fonts, or custom Jekyll plugins are required to build or view it.

## Preview locally

Install Ruby (3.3 recommended) and Bundler, then run these commands from this directory:

```sh
bundle install
bundle exec jekyll serve
```

Open http://127.0.0.1:4000. To include drafts locally:

```sh
bundle exec jekyll serve --drafts
```

## Edit the homepage

Edit `index.md` for the biography, `_config.yml` for site metadata, and `assets/css/main.css` for styling. The portrait is `assets/img/me.jpg`.

## Publish a blog article

Create `_posts/YYYY-MM-DD-short-title.md`, for example `_posts/2026-11-30-my-first-article.md`:

```markdown
---
title: "My first article"
description: "A short summary for the blog index."
---

Write your article in **Markdown**.

## A section

Add paragraphs, links, lists, images, and fenced code blocks.
```

The article appears automatically on `/blog/` and in `/feed.xml`. Its URL is `/blog/2026/my-first-article/`. Keep filenames unique within each year. Future-dated articles appear after their publication date when the site is rebuilt; the workflow runs on a push or manual dispatch, not on a timer.

Start unfinished articles in `_drafts/`; an example is included. To publish one, move it to `_posts/` and add a date prefix to the filename. Drafts are excluded from normal builds. Do not commit confidential drafts to a public repository: the Markdown source itself is public there.

To add an image, put it in `assets/img/` and use this inside Markdown:

```liquid
![Description]({{ '/assets/img/your-image.jpg' | relative_url }})
```

Use the same `relative_url` pattern for links to local PDFs. Inline and display equations are not enabled by default; standard Markdown, HTML, and code highlighting work without additional browser libraries.

## Add a news update

Create a Markdown file in `_news/`:

```markdown
---
date: 2026-11-30
inline: true
---

Our new [paper](https://arxiv.org/) is available.
```

News is shown newest first on the homepage and `/news/`, separately from blog articles. News also retains individual `/news/announcement_N/` pages.

## Deploy to the existing GitHub Pages address

The included `.github/workflows/deploy.yml` builds pull requests and deploys pushes to `main` or `master` using GitHub Pages. It requires no custom secrets.

1. Make a migration branch in your `benhey/benhey.github.io` repository and replace the old site tree with this directory's contents, including hidden files. Preserve the repository's `.git` directory. Remove the old theme files and old workflows as part of the replacement; merely copying over them leaves the old plugins and demo pages active.
2. Review and merge the migration branch into the default branch. The workflow deploys pushes to either `main` or `master`, so do not use either as the migration branch name.
3. In repository Settings → Pages, select **GitHub Actions** as the source, then run the workflow if needed.

`url` is already `https://benhey.github.io`, and `baseurl` is empty for that address. For a project-site preview, set `baseurl` to the repository path, for example `/preview`.

This delivery is a local conversion. It has not been pushed to GitHub or deployed. See `MIGRATION.md` for the content inventory and pre-existing missing PDFs.

## Build

```sh
JEKYLL_ENV=production bundle exec jekyll build
```

The generated site is in `_site/`; do not commit it. Commit `Gemfile.lock` for reproducible dependencies. To intentionally update dependencies later, run `bundle update`, check the local preview, and commit the updated lockfile.
