---
paths:
  - "packages/ragmir-landing/**"
---

# Landing site

- The landing is a static, telemetry-free Astro site with no vendor deployment configuration and
  no runtime calls to third parties. Keep it that way. The legal notice says so
  (`src/content/pages/en/legal.md` and its translations): change it in every language before the
  site sets a cookie, stores anything but `ragmir-locale`, or loads a file from another origin.
- JCODE WORKS LTD publishes the site; Ragmir's author and licensor is Jean-Baptiste Thery. The
  facts of both live in `src/lib/maintainer.ts`, and the company's match its Companies House entry.
- Interface strings live in `messages/en.json`, `fr.json`, `es.json`, and `zh.json` (Simplified
  Chinese); add each key to all four, in the same order. Long-form pages live in content
  collections: `src/content/pages/<locale>/<path>.md`, served at `/<path>/` in English and
  `/<locale>/<path>/` otherwise; the guides of `docs/` render at `/docs/<file>/` from their only
  copy, with their search metadata in `src/lib/docs-pages.ts`, and their Markdown is served at
  `/docs/<file>.md`. Every long-form page exists in all four locales, under a localized path tied
  to the English page by `translationKey`; the docs stay in English. Link pages through
  `localizedHref` and `localizeProjectLinks`, never a hard-coded English path, and translate a new
  or changed page in the same change.
- An English page with translations redirects, before paint, to the reader's browser language
  (Chinese of any script goes to `zh`); a language picked in the menu is stored as `ragmir-locale`
  and wins. A translated page never redirects.
- The sitemap gives a long-form page the `lastmod` of its front-matter `dateModified`, and a docs
  page the date of its last Git commit, and `scripts/audit-seo-build.mjs` checks both: set
  `dateModified` in every locale whenever a page's content changes, never for a rebuild.
- Search results show a title whole up to about 65 Latin letters and a description up to about 165,
  and a Chinese character takes the room of 2.2 letters: a Chinese description holds about 75
  characters. The build audit checks both on every page; put what matters first, never pad.
- A passage left in English on a translated page, such as a quote or a card to the docs, carries
  `lang="en"`, so a screen reader pronounces it right.
- The docs use their own layout, `src/components/docs-page.astro`, rather than Starlight, which
  would take over their routes, the Markdown pipeline, and the navigation bar they share with the
  rest of the site.
- Every guide, use case, and integration page sets `setup:` in its front matter: the card before
  its text offers one of the prompts in `src/content/setup-prompts.ts`, whose `agents` prompt is
  the canonical setup prompt, then explains what the agent does. Keep each prompt's commands true
  to the docs, and keep the manual steps on the page. Show any prompt with `PromptBlock`, a code
  block with its own copy button, never in a text field.
- Titles and body text use the type scale in `src/styles/global.css` (`type-title`,
  `type-section`, `type-subsection`, `type-lead`), the home hero apart; do not size headings
  with ad hoc text utilities.
- Translate new or changed copy for `fr`, `es`, and `zh` with a subagent on Haiku (Agent tool,
  `model: "haiku"`) or a direct Anthropic API call with the key exported in `~/.zshrc` and the
  model `claude-haiku-5-5`, never with a larger model. Review key order, placeholders, product
  names, and the no-em-dash rule before committing.
- `public/llms.txt` and `public/ai.txt` are copies of the root `llms.txt`: edit the root file,
  never a copy.
- Guide pictures keep a stable address in `public/guides/`. Terminals and charts are lossless WebP,
  which no smaller copy beats. A PDF page, an application window, or a portrait also has smaller
  WebP copies, named after their width in its `srcset`: remake them whenever the picture changes.
  The build audit checks that every size exists.
- The format list comes from `src/content/supported-formats.ts` and must match
  `docs/supported-formats.md`; integration cards live in `src/components/sections/integrations.astro`.
- Check with `pnpm --filter @jcode.labs/ragmir-landing check` and
  `pnpm --filter @jcode.labs/ragmir-landing test`; `pnpm dev:landing` serves it locally. Verify a
  visual change in a browser at desktop and mobile widths before calling it done.
