# Migration to focused retrieval

> On the web: [ragmir.com/docs/migration](https://ragmir.com/docs/migration/)

This is a breaking surface change. Ragmir now concentrates on local indexing, search, exact
citations, OCR, and integration with developer agents.

## LanceDB 0.42 and the Node.js 26 toolchain (6.22)

Ragmir now stores its index with LanceDB 0.42 and Apache Arrow 21. Since 0.31, LanceDB lists
Transformers.js and the OpenAI client as optional dependencies of its own embedding functions, so a
default install now also carries Transformers.js, ONNX Runtime, and Sharp. On macOS, a fresh
`npm install` grew from 173 MB to 842 MB on disk, and its download from 101 MB to 346 MB. Ragmir
never calls those embedding functions, and `local-hash` still never loads Transformers.js, ONNX
Runtime, or Sharp. To use the `transformers` provider, keep installing `@huggingface/transformers`
in the project, so the project chooses its version rather than LanceDB.

Two install steps change:

- pnpm 11 and later stop an install with `ERR_PNPM_IGNORED_BUILDS` when a dependency has an
  install script nobody has reviewed, and `onnxruntime-node` and `protobufjs` now have one. Ragmir
  needs neither: run `pnpm approve-builds '!onnxruntime-node' '!protobufjs'`, then
  `pnpm install`. pnpm writes both packages as `false` under `allowBuilds` in
  `pnpm-workspace.yaml`; commit that file so teammates and CI install the same way.
- On Linux x64, the `onnxruntime-node` install script downloads its CUDA provider, 236 MB from
  NuGet, whether or not the machine has a GPU. Ragmir does not use it: set
  `ONNXRUNTIME_NODE_INSTALL=skip` for the install, for example in CI or a container build. The
  official images set it and the slim image removes those packages; the agent plugins and the
  Python client set it when they start Ragmir through `npx`.

LanceDB 0.42 also removes a longer list of English stop words from keyword search by default,
including `who`, `what`, and `how`. Ragmir now pins the 33 words of the previous default, so keyword
matching stays the same. The keyword policy moves to version 5: existing indexes stay searchable,
`rgr doctor` reports `readiness.lexicalIndexCurrent: false`, and the next `rgr ingest` or
`rgr upgrade` stages a validated rebuild before activating it.

The repository now builds, tests, and releases on Node.js 26 with pnpm 12, and the official images
run on `node:26-trixie-slim` (Debian 13). An image that extends them installs Debian 13 packages.
The published package still runs on Node.js 22.12 or later, and every change runs the Core tests on
Node.js 22 on Linux, macOS, and Windows.

## Keyword ranks lead hybrid fusion (6.21)

Hybrid search fused its candidate lists by reciprocal rank with `k = 60` and, with a Transformers
model, equal weights. At `k = 60` the passage a list ranks first scores only 1.17 times the one it
ranks eleventh, so rank differences barely counted, and at equal weights the vector neighbors of a
question's common words crowded out the passages that hold its rarer ones. Fusion now uses
`k = 10`, where the first scores twice the eleventh, and Transformers vectors weigh half as much as
keyword ranks. `local-hash` vectors keep their weight of 0.01.

Measured with `rgr evaluate` on golden sets from three corpora (this repository, French office
documents, and a product codebase), `local-hash` MRR@10 rose on all three, from 0.52 to 0.59 on
this repository, and no refusal changed. With `multilingual-e5-small` and `mxbai-embed-xsmall-v1`,
MRR@10 rose by about 0.10 on three of the four indexes and fell by 0.015 on the French documents
with e5. On average the right file reached the top 3 for 74% of questions instead of 67%, and the
top 10 for 0.9 points fewer.

Evidence matching also stops refusing three kinds of correct passage. A year in the question
matches a date written `18.05.2026`, a qualified name such as `push_subscription.fcm_token`
matches a schema that declares the table and the column apart, and a dotted abbreviation such as
"e.g." is no longer an identifier a passage must contain.

The ranking policy moves to version 12. No index needs rebuilding, because ranking is applied at
search time, but a stored retrieval-quality report no longer verifies the active policy: rerun
`rgr evaluate`.

## A strong vector match stops rescuing near-domain questions (6.20)

`mxbai-embed-xsmall-v1` answers from farther away than the other calibrated models, and its
strong-evidence distance of 0.9 sat above where questions about features a corpus does not hold
land. Measured with `rgr evaluate` on a 159-case set of this repository, their nearest passage has
a median distance of 0.829 against 0.986 for an answerable question, so the override cancelled the
weak-evidence flag on them wholesale and a question whose subject the passage never mentions came
back answered.

The strong-evidence distance is now 0.65 for that model. It refuses 8 more of the 40 near-domain
questions, taking their false positives from 0.85 to 0.65, the whole set's from 0.53 to 0.41, and
abstention accuracy from 0.47 to 0.59. Answer rate, recall at 1, 3, and 5, precision at 5, MRR,
and nDCG are unchanged to four decimals, because an answerable question keeps a passage that holds
the question's words and never depended on the override. `multilingual-e5-small` and Granite R2
were already calibrated below that band and do not change.

The ranking policy moves to version 11. No index needs rebuilding, because evidence rules are
applied at search time, but a stored retrieval-quality report no longer verifies the active
policy: rerun `rgr evaluate`.

## Spreadsheet rows share a passage with their table (6.20)

A sheet of short rows produced one passage per row. Measured on a real design-system workbook, one
sheet held 264 passages averaging 175 characters, so every vector covered a single line and a
search returned one row where the question was about the table. Ragmir now fills a passage up to
`chunkSize` across consecutive rows and cites the whole cell range, such as
`book.xlsx:sheet=Dashboard:cells=A2-F12#0`. That workbook went to 48 passages averaging 971
characters, and the 25 measured files of that corpus went from 502 passages to 286.

Nothing a row expressed is given up, because rows pack only when every part of their citation
agrees: the same sheet, the same table header, the same context path, and a cell range on both.
Two tables in one sheet, two sheets, and a sheet chart each stay apart, and a sheet whose rows
already fill a passage is untouched. Slides and Markdown sections still keep one passage each.

The extraction policy moves to parser version 9, so the next `rgr ingest` or `rgr upgrade` stages a
validated rebuild before activating it. Citations into a spreadsheet taken from an older index
still resolve, but they name a single row where the new index names the range that contains it.

## A question whose rarest word is unknown needs vector evidence (6.19)

A semantic model used to keep its vector evidence unless *every* word of a question was absent from
the index, which almost never happens, so near-domain questions about features a corpus does not
hold were answered with the nearest plausible passage. Ragmir now treats the question's single most
distinctive word as its focus: when that word occurs nowhere, neither exactly nor through a fuzzy
keyword match, only a passage within the vocabulary-free distance may answer. Measured with
`rgr evaluate` on two real bases, this refused 8 more unanswerable questions at the cost of one
answerable one of 119, and cost nothing on the larger base. False positives fell from 0.63 to 0.53
on an English repository and from 0.86 to 0.79 on French office documents, with Recall@10, nDCG@10
and MRR@10 unchanged within a thousandth. The one loss was a question whose verb its documents
never use. The ranking policy moves to version 10, so
stored retrieval-quality reports no longer verify the active policy: rerun `rgr evaluate`. No index
needs rebuilding, because ranking is applied at search time.

## French elisions match the words they carry (6.18)

Keyword matching now separates a French elision from its word and treats every apostrophe shape as
one mark, so `l’établissement`, `l'établissement`, and `établissement` reach the same term, and a
question written with a typographic apostrophe keeps its keyword evidence. `aujourd'hui`, `don't`,
and `user's` stay whole. The same folding feeds the words a question is measured on, so French
phrasing (`combien`, `pourquoi`, `qu'est`) no longer outweighs the words the question is about. The
keyword policy moves to version 4: existing indexes stay searchable, `rgr doctor` reports
`readiness.lexicalIndexCurrent: false`, and the next `rgr ingest` or `rgr upgrade` stages a
validated rebuild before activating it.

## Short pages share one passage (6.18)

A paginated document whose pages hold little text no longer produces one passage per page. Ragmir
fills a passage up to `chunkSize` across consecutive pages and cites the whole range, such as
`agenda.pdf:p1-p9#0`. An agenda PDF measured here went from 23 passages of 91 characters to 5 of
about 1,100, so each embedding covers a readable unit and the per-document result cap returns
evidence instead of fragments. Pages that already fill a passage are untouched. Only pagination
packs this way: slides, spreadsheet regions, and Markdown sections name a passage and answer
`contextPaths` filters, so they keep one passage each. The extraction policy moves to parser
version 8, so the next `rgr ingest` stages a validated rebuild.

## Readiness refuses a source that does not exist (6.18)

`rgr doctor` now reports `unresolvedSources` and `readiness.sourceRulesResolved`. A source file or
folder listed in the configuration that is no longer on disk contributes nothing, so `ready` is
`false` while one remains and the next steps name the entries to correct. Before this, a base whose
sources had moved away reported `ready: true` and `coverageComplete: true`, because every count
measured only the files discovery had found. `rgr audit` already listed them under
`sourceRules.unmatchedSources`. A successful ingestion records the finding in its health snapshot,
so the default `rgr doctor` reports it without an O(corpus) pass; an index built before this release
reports `unresolvedSources.count: null` until the next ingestion, which reads as unknown and does
not hold readiness back.

## Markdown front matter forms one passage (6.16)

A Markdown page that opens with YAML (`---`) or TOML (`+++`) front matter keeps that block whole:
its closing `---` no longer reads as a heading underline, which named the first section after the
block's last line. A page without a level-1 heading, as Astro, Docusaurus, and Hugo write them, now
roots every section's context path at its front matter `title`, and `ragmir_sources` lists each
page's `title` and `description` (or `summary`). The extraction policy moves to parser version 7,
so the next `rgr ingest` stages a validated rebuild; the previous index keeps serving until it
activates.

## Settings from project config files need approval on each machine (6.16)

A project config file can arrive with a clone or a pull, so the settings in it that run a program,
send data off the machine, or read outside the project now wait for an approval on each machine:
extractor commands, an embedding endpoint outside the machine and its `embeddingApiKeyEnv`,
`transformersAllowRemoteModels: true`, and sources or a `rawDir` outside the project root. After
updating, run `rgr trust` once in a project that uses them (`rgr trust --yes` on a server or in
CI). Until then, extractors do not run, outside sources are skipped, and embedding calls to the
endpoint fail with `UNTRUSTED_CONFIG` before sending anything. Settings passed through `RAGMIR_*`
environment variables need no approval; containers and CI jobs that review their configuration
elsewhere can set `RAGMIR_TRUST_PROJECT_CONFIG=1`. See
[Settings that need approval](./configuration.md#settings-that-need-approval-on-each-machine).

## Repository renamed to jcode-works/ragmir (6.15.1)

The GitHub repository is now [`jcode-works/ragmir`](https://github.com/jcode-works/ragmir).
GitHub redirects the previous repository URLs, clones, and plugin marketplace sources, so existing
installs keep working. Use the new name in new commands, and update a saved Git remote when
convenient:

```bash
git remote set-url origin https://github.com/jcode-works/ragmir.git
```

Package names do not change: `@jcode.labs/ragmir` on npm, `ragmir`, `langchain-ragmir`, and
`llama-index-retrievers-ragmir` on PyPI, the `ghcr.io/jcode-works/ragmir` image, and the MCP
Registry entry `io.github.jcode-works/ragmir`. The Context7 library is now `/jcode-works/ragmir`.

## XMind maps and more than 230 new file types (6.15)

The next `rgr ingest` indexes file types that Ragmir skipped before: XMind maps (one section per
sheet), XML property lists, C++ module and inline files, Perl modules and tests, Gherkin features,
Robot Framework suites, XSLT, MSBuild and WiX projects, Phoenix and other web templates,
`CITATION.cff`, `NEWS`, and more. They join the index as new files; files already indexed are not
re-read, and no rebuild is staged.

Terraform state and variable files (`.tfstate`, `.tfvars`) and Firebase `GoogleService-Info.plist`
are skipped as secrets: `rgr audit --unsupported` lists them as sensitive files instead of
unsupported ones. A project that added one of these extensions through `includeExtensions` sees
those files leave the index at the next ingest.

## Dotenv templates with masked values (6.14)

Dotenv templates such as `.env.example`, `.env.local.sample`, `env.template`, or `app.env.dist`
now index their variable names and comments with every value replaced by `(value omitted)`, each on
its own line, so an agent can answer "which variables does this service need?" without reading a
secret left in a template. `.env` and every other `.env.*` file stay skipped as secrets.

Templates whose name does not start with `.env.`, such as `env.example`, were indexed with their
values before. The extraction policy moves to parser version 6, so the next `rgr ingest` stages a
validated rebuild without those values; the previous index keeps serving until it activates.

## Keyword-only evidence and GPU ingestion (6.5)

Existing indexes stay searchable after the update; nothing needs rebuilding.

- **Ranking policy version 9.** With a Transformers model, a passage that only the keyword search
  returned, without vector support, is flagged `weakEvidence` below half of the question's
  IDF-weighted words instead of 30%. One shared everyday word no longer makes an off-topic question
  look answered: three real bases refused 68 of 90 off-topic questions instead of 54, with the
  same rankings and no correct answer refused. Rerun `rgr evaluate`: stored quality reports no
  longer verify the active policy.
- **`local-hash` refuses unsupported answers.** Without a model, search now also answers nothing
  when none of its first five passages holds 30% of the question's IDF-weighted words, or when
  words found nowhere in the index carry half of the question's IDF weight. The same bases refused
  65 of 90 off-topic and 27 of 100 near-domain questions instead of 12 and 1, and none of 250
  answerable ones.
- **Coverage follows the keyword index.** A misspelled word counts through the fuzzy match that
  found it, and JSONPath, dotted identifiers, and elided words (`l'abstention`) count by part.
- **Keyword query, file names, and headings.** The keyword query weights function words such as
  "what", "de", or "les" at 0.3, and passages gain up to 20% when their file name or heading path
  holds words of the question, unless more than half of the passages hold those words.
  On a French and Java monorepo the right file reached the top 3 for 77% of questions instead of
  73% with a model, and 63% instead of 46% without one.
- **Faster warm searches.** A long-running process remembers the query-independent work done per
  passage text and file path. Median warm searches on three real bases took 16 to 36 ms instead
  of 20 to 39 ms.
- **GPU ingestion.** Set `ingestEmbeddingDevice: "webgpu"` to embed document batches on the GPU.
  Search keeps embedding queries on the CPU, and a runtime without WebGPU falls back to it.
- **Explicit ingest with external extractors.** `rgr upgrade` and `rgr doctor --fix` never run
  configured OCR or legacy Word commands on their own. When such an advisory stands, their next
  step now names `rgr ingest` (or `rgr ingest --rebuild`) instead of a repair that cannot ingest.
- **Evaluation latency.** `rgr evaluate` still scores cases concurrently, but takes `p50LatencyMs`
  and `p95LatencyMs` from an untimed warm-up and up to ten sequential searches. Earlier reports
  timed concurrent cases, which waited behind each other and read several times higher.

## Index noise floor and weak answers (6.4)

Existing indexes stay searchable after the update; nothing needs deleting.

- **Ranking policy version 8.** Transformers search caps strong vector evidence with each index's
  noise floor and answers nothing when its first five results are all `weakEvidence`.
  `mxbai-embed-xsmall-v1` flags a passage as weak below 30% of the question's IDF-weighted words
  instead of 50%. Rerun `rgr evaluate`: stored quality reports no longer verify the active policy.
- **Noise floor.** `rgr ingest` stores the floor in the index manifest. An older index measures it
  once per process on its first search until the next `rgr ingest`.
- **Typed migration error.** A config with retired fields now throws `CONFIG_MIGRATION_REQUIRED`
  instead of an internal error. Run `rgr upgrade`.
- **Fragmented indexes.** `rgr doctor` asks for `rgr storage optimize` when an index is split into
  many small fragments, which slowed searches up to five times on indexes built before automatic
  compaction.

## Canonical paths, live freshness, and calibrated evidence (6.2)

Existing indexes stay searchable after the update; nothing needs deleting.

- **Canonical paths.** Ragmir now stores and cites paths with forward slashes and in Unicode NFC on
  every platform. Files whose names were stored decomposed (common for accented names copied from
  archives, sync clients, or older Mac volumes) and every file of a Windows index are re-indexed
  once by the next `rgr ingest`, which only re-embeds those files. Until then, path filters and
  citations match both forms. `rgr doctor` counts the remaining `noncanonicalPaths`.
- **Exclusions that work.** An exclusion typed in composed form now also excludes a decomposed file,
  and case-variant names on case-insensitive volumes. Run `rgr audit` after the update: files that
  your rules meant to exclude may leave the index on the next ingest, and `sourceRules` lists rules
  that still match nothing.
- **Default exclusions.** Tool state (`.claude`, `.codex`, ...), dependency caches, lockfiles, and
  minified bundles are skipped unless a source names them. Set `defaultExcludes: false` to keep the
  previous selection.
- **Freshness.** `rgr doctor`, `ragmir_status`, and `ragmir://context` compare files by size and
  modification time instead of repeating the ingest-time snapshot (`cost` becomes `O(files)`), so
  `coverageComplete` and `ready` turn false when sources changed since the last ingest.
- **Ranking policy version 7.** Model-calibrated abstention, IDF-weighted keyword evidence,
  `weakEvidence`, path priors, code-definition boosts, translation collapsing, and crowding-aware
  candidates change rankings. Rerun `rgr evaluate`: stored quality reports no longer verify the
  active policy. Set `pathPriors: false` or `collapseLocaleVariants: false` to compare.
- **MCP output.** `ragmir_status` no longer returns ingestion limits and extractor commands
  (`rgr limits` keeps them); it adds `knowledgeBase`, `coverage`, `scopes`, and `workspace`.
  `ragmir_audit` returns a summary unless `detail: true`. Repeated passages in one MCP session come
  back as `seen` stubs; set `mcpSeenResults: "include"` to keep the previous behavior. Unknown
  arguments are reported instead of rejected.
- **Runner.** `rgr setup` and `rgr install-skill` regenerate `.ragmir/run.cjs`, which now finds the
  project's package without a version-specific path. Rerun one of them in projects whose runner
  still names a removed install.

## Code-aware keyword index

This release adds relative source paths and identifier parts to the full-text index, lets BM25 lead
the default `local-hash` fusion, and shrinks candidate pools to the fusion bound. Existing indexes
stay searchable after the package update: `rgr doctor` reports
`readiness.lexicalIndexCurrent: false`, and the next `rgr ingest` or `rgr upgrade` stages a full
rebuild with the new keyword terms, then activates it only after validation. Embedded text is
unchanged, but the rebuild still recomputes vectors; plan for a normal ingestion time with a
semantic model. Rerun `rgr evaluate`: the ranking policy fingerprint changed, so previous quality
reports no longer verify the active policy.

## Accent-folded keyword index

The full-text index now stores keyword text folded like queries, so accented and unaccented
spellings match: "refraction" and "réfraction" both reach a passage that prints "Réfraction".
Indexes built before this change stay searchable, `rgr doctor` reports
`readiness.lexicalIndexCurrent: false`, and the next `rgr ingest` or `rgr upgrade` stages the same
validated full rebuild as above.

## Upgrade an existing project

Use Node.js 22.12 or later, update `@jcode.labs/ragmir` with your package manager, then run:

```bash
rgr upgrade --check
rgr upgrade
rgr doctor --deep
rgr audit --unsupported
```

`upgrade --check` reports `config-migration-required` when the configuration contains
`privacyProfile`, `acceptedRisks`, `redaction`, `accessLog`, or `accessLogPath`. Normal operations
reject those keys instead of silently ignoring a previous masking requirement.

`rgr upgrade` saves an owner-readable backup beside the config as
`config.json.before-core-focus-<id>.json`, removes retired keys, refreshes managed helpers, and stages
a new index when its policy is incompatible. It preserves the old index until a replacement passes
validation and activates atomically. Failed or interrupted rebuilds can be resumed with the same
command. Do not delete `.ragmir/storage/` first.

Source text is preserved without masking. Old strict profiles retain explicit disabled model
downloads and external extractors plus their smaller MCP limits after migration. Enable local OCR
again deliberately if needed. The backup remains local and should not be committed.

## Removed surfaces and replacements

| Removed | Use instead |
| --- | --- |
| Ragmir Chat and `rgr chat` | Your coding agent or a local/self-hosted chat; see the [four integration workflows](./agent-integration.md). |
| Ragmir TTS and `rgr audio` | A separate TTS tool receiving text from your application. |
| `ask()` / `rgr ask` | `search()` and exact citations, with synthesis in the consumer. |
| `research()` / `rgr research` | An agent-controlled loop of search and citation expansion. |
| Prompt routing | Let the consuming agent select Ragmir when local evidence is useful. |
| Team sync, snapshots, comparisons | Normal Git/file sharing, then local `rgr ingest` and `rgr audit`. |
| Portable runtime bundles | Install Ragmir on the destination, select local sources, and index there. |
| Redaction/privacy profiles | Source exclusions plus an appropriately hosted consuming model. |
| Access logs and usage reports | Host-level observability; ingestion metrics remain available. |
| Audio/report/legal skills | The single Ragmir retrieval skill plus your own task instructions. |
| `ragmir` and `kb` executable aliases | `rgr`. |
| MCP evaluation/security/usage/router tools | Four retrieval tools; evaluation and security audit stay in CLI/API. |

Remove old `@jcode.labs/ragmir-chat` and `@jcode.labs/ragmir-tts` dependencies from your application
when it no longer uses them. This repository no longer builds or publishes those packages; already
published versions are unaffected. Review and remove old specialized skill copies or links in your
agent configuration. Upgrade installs the current retrieval skill but does not delete independently
managed or user-edited skill directories. Restart MCP clients to refresh their tool lists.

## Semantic retrieval

`@huggingface/transformers` is now an optional peer dependency. Install it explicitly when using
the semantic provider:

```bash
pnpm add -D @huggingface/transformers
```

Existing cached models remain usable. `local-hash` works without Transformers, ONNX Runtime, Sharp,
or a generative model. OCR, supported document parsers, incremental ingestion, source filters,
quality evaluation, storage maintenance, and monorepo routing remain available.

This iteration changes parser/chunk policy to preserve XLSX header relationships. Existing indexes
therefore need the staged rebuild performed by `rgr upgrade`. Previous quality reports must be
rerun because the ranking policy now protects exact identifiers and rejects uninformative lexical
matches. Existing citation strings remain supported; consumers can additionally pass the returned
`evidence.id` to API/MCP expansion to detect changed indexed content.

Long search requests no longer collapse to their final question. Split requests above 20,000
UTF-16 code units into focused searches and inspect `--explain` when diagnosing retrieval.
