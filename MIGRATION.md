# Migration notes

Converted from `benhey/benhey.github.io`, source commit `5495b688a8ec92103017cecdb70756e089392ae3`, on November 30, 2026.

## Preserved

- Biography text and its external links.
- All 41 news entries, their dates and content.
- The homepage, `/news/`, and individual `/news/announcement_N/` paths.
- All files present in the original `assets/pdf/` and `assets/code/` directories, at the same paths.
- The portrait, resized from roughly 10 MB to 134 KB for faster loading.
- Centered layout, right-hand portrait on larger screens, purple links, and light/dark themes. Typography uses local system fonts, so it may differ slightly by device.
- The MIT license notice from the original project.

Local file links in news now use Jekyll's `relative_url` filter, so they also resolve from the news archive, individual news pages, and project-site subpaths. Surrounding whitespace in link destinations was trimmed.

## Added

- `/blog/` and an article layout using built-in Jekyll posts.
- An unpublished example in `_drafts/my-first-article.md`.
- An Atom feed at `/feed.xml` (labeled RSS in the interface).
- A skip link, visible keyboard focus, responsive mobile layout, and accessible theme-toggle labels.
- One GitHub Pages build/deployment workflow; pull requests build without deploying.

## Removed from the new site

The al-folio demo blog posts, demonstration pages/projects/books, external demo feeds, search command palette, scroll progress bar, Bootstrap, icon libraries, analytics, and the theme's plugins and auxiliary build pipelines are not carried into the minimal site. The old demo URLs will no longer be published. These are framework examples rather than original articles identified in the source; the complete original source is supplied separately as `original-website-source.zip` if any should be restored.

The original checkout and remote repository have not been modified. The new site contains no fabricated published articles. Its blog initially shows an empty state until you publish your first post.

## Existing missing PDFs

These 10 linked file paths are absent from both the source checkout and the published `gh-pages` branch. They were not removed by the conversion. Their links are retained so adding the original files at these paths restores them without editing the news. Direct HTTP recovery was unavailable in the execution environment; the two Git branches were checked directly.

```text
IDM.pdf
assets/pdf/IDM.pdf
assets/pdf/IDM_slide.pdf
assets/pdf/arxiv_cor.pdf
assets/pdf/cor20230913.pdf
assets/pdf/fipla.pdf
assets/pdf/poster_electronic.pdf
assets/pdf/presentation_causality_group_20231011.pdf
causality_in_practice_2023_06_12_part_1.pdf
causality_in_practice_2023_06_12_part_2.pdf
```

## Verification

- Real Jekyll production build passed (Jekyll 4.3.4).
- All 41 news bodies and the biography compared against the original source.
- Generated local links checked; no newly missing file paths beyond the 10 listed above.
- A separate fixture build verified a published Markdown article, fenced code highlighting, draft preview, feed XML escaping and entries, and links under a `/test` base URL.
- Browser checked homepage, blog navigation, theme toggle, and a 390-pixel mobile layout with no horizontal overflow.
- GitHub Actions workflow supplied but not executed on GitHub; no remote deployment was performed.
