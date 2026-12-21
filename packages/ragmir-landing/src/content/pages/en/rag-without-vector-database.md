---
title: "RAG without a vector database, GPU, or API key | Ragmir"
description: "When BM25 keyword search plus optional local embeddings is enough for RAG: how Ragmir's default path works, what it measured, and the honest trade-offs."
h1: "RAG without a vector database: when keyword search is enough"
summary: "RAG needs a search index, not a vector database server. Ragmir's default local-hash retrieval ranks BM25 keyword evidence first in an embedded index under the project's .ragmir folder. It needs no embedding model, GPU, or API key. On Ragmir's own repository it put an answering file in the top 3 for 84% of 89 developer questions and in the top 10 for 99%. Add a local embedding model when questions use words your documents do not."
section: guide
setup: agents
translationKey: "rag-without-vector-database"
datePublished: 2026-11-27
dateModified: 2026-12-21
related: ["agentic-rag", "benchmarks", "local-rag"]
---

RAG needs a way to find the passages that answer a question. It does not need a database server.

Ragmir does this in one Node.js process. Parsing, the index, and search run where Ragmir runs. The
index is an embedded LanceDB store in the git-ignored `.ragmir/` folder.

There is no database server to deploy and no embedding API to call. With the default `local-hash`
provider, there is no model to download either. The agent or application that calls Ragmir writes
the answer with the model it chooses.

## Can RAG work without a vector database?

Yes, when keyword evidence carries the answer. The default `local-hash` provider works like this:

1. **BM25 leads.** The full-text index covers each passage's body, structural context, and cited
   header text. It also covers the relative source path and the parts of camelCase, PascalCase,
   acronym, and letter-digit identifiers. A question about "login attempts" can therefore reach
   `LoginAttemptService.java`.
2. **Text is folded.** Case, accents, and other diacritics fold the same way in passages and
   queries. The analyzer then applies English stemming and removes English stop words.
3. **Hashed vectors only break ties.** The `local-hash` vector is a hashed lexical signal without
   inverse document frequency. It gets a weight of 0.01 in the reciprocal-rank fusion. It only
   breaks ties or appends passages the full-text index did not return.
4. **Weak evidence returns nothing.** `local-hash` requires lexical evidence. It answers nothing
   when the words found nowhere in the index carry half of the question's IDF weight. An example
   is "How does it sync with Pinecone?" on a corpus that never mentions Pinecone. A search whose
   first five results are all weak also returns no result.

So even the default keeps vectors. They are hashed, they live in the project's `.ragmir/` folder,
and no server holds them.

## Hybrid search: BM25 plus optional local embeddings

With a local Transformers model, Ragmir fuses vector and full-text results by reciprocal-rank
fusion with `k = 10`, keyword ranks weighing twice the vector ones. The model runs through the
optional `@huggingface/transformers` peer:

```bash
pnpm add -D @huggingface/transformers
pnpm exec rgr setup --semantic
pnpm exec rgr ingest
```

`rgr setup --semantic` installs the model this machine suits (multilingual Granite R2 on most),
unless the project already chose one. `rgr models list` shows each model's download size and the
memory indexing needs. Changing the model stages a validated rebuild on the next ingest.

To embed with a model you already serve, set `embeddingProvider: "openai-compatible"`. Ragmir then
posts to Ollama, vLLM, or another OpenAI-compatible endpoint. Passage text and queries go to that
endpoint.

## RAG without a GPU or an API key

- **Retrieval needs neither.** `local-hash` runs offline on the CPU with no model, GPU, or API key.
  Semantic models run on the CPU too. A GPU is optional. It only embeds ingestion batches
  (`ingestEmbeddingDevice: "webgpu"`). Search keeps embedding short queries on the CPU.
- **The answer is a separate choice.** The model your agent or application calls may need a key. A
  local model keeps passages on the machine when the whole application runs locally. One example is
  Ollama with its cloud features disabled. The [agent integration guide](/docs/agent-integration/)
  has that example.

## What the measurements show

On December 21, 2026, `pnpm bench:competitors` asked 89 developer questions, 30 off-topic questions,
and 40 near-domain questions over 305 files of Ragmir's repository, in Ragmir and in other local
retrieval libraries. The [benchmarks](/benchmarks/#against-other-retrieval-stacks) give the full
table, a chart, and the raw report.

Without any model, Ragmir ranked an answering file in the top 3 more often (84%) than the
LangChain.js pipeline with an embedding model (70%). It also returned nothing for most off-topic
questions.

Adding `mxbai-embed-xsmall-v1` raised the top 3 from 84 to 87%. It also raised the refusals of off-topic and
near-domain questions.

## Trade-offs to weigh

- **Vocabulary.** Keywords find the words your documents use. Add a model when questions use other
  words (synonyms, paraphrases, another language). Add one too when refusals should follow
  meaning instead of keywords. Without a model, an agent can send its own `lex` keywords, a `vec`
  paraphrase, or a `hyde` likely answer with the question. Ragmir searches their words, which
  reach passages the question's own words miss.
- **Refusals follow keywords.** A near-domain question that shares the project's vocabulary can
  still return passages, as the near-domain column shows.
- **Speed.** The in-memory libraries answered faster. Ragmir searches an on-disk index that
  ingests incrementally.
- **Your corpus decides.** One repository is not yours. Run `rgr evaluate` on your own questions,
  with and without a model, before choosing.

## Is this vectorless RAG?

No, vectorless RAG is a different idea. The PageIndex project describes it as building a
"hierarchical tree index" for each document, like "a table of contents optimized for LLMs and
agents". An LLM then searches that tree by reasoning, with "no vector DBs or chunking".

Ragmir chunks documents and keeps hashed or model vectors next to a keyword index. It ranks
passages without asking a generative model to pick them.

An agent can still navigate by structure. `ragmir_sources` with `outline: true` returns a
document's sections with the citation of each section's first passage. Expanding each
`nextCitation` with `ragmir_expand` reads a document through.

## Try it

```bash
pnpm add -D @jcode.labs/ragmir
pnpm exec rgr setup --no-ingest --agents claude,codex
pnpm exec rgr sources add "docs/**/*.md" "specs/**/*.docx" "src/**/*.ts"
pnpm exec rgr ingest
pnpm exec rgr search "authentication contract" --compact
```

Add `--explain` to a search to see each result's keyword and vector ranks and its matched terms.

## Next steps

- [What is agentic RAG?](/agentic-rag/)
- [Benchmarks, method, and limits](/benchmarks/)
- [Configuration: ranking and abstention](/docs/configuration/)
- [Build a local RAG](/local-rag/)
