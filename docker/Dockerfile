# Official Ragmir images: the published `rgr` CLI and stdio MCP server on Node.js 26.
#
#   slim  ghcr.io/jcode-works/ragmir:<version>       local-hash retrieval, no model runtime
#   full  ghcr.io/jcode-works/ragmir:<version>-full  adds the semantic model runtime and local OCR
#
# The release workflow builds both targets for linux/amd64 and linux/arm64 from the npm version it
# just published. Mount the project to index at /workspace; the index stays on that mount.
FROM node:26-trixie-slim AS slim

ARG RAGMIR_VERSION

LABEL org.opencontainers.image.title="Ragmir" \
      org.opencontainers.image.description="Cited local retrieval for agents: rgr CLI and stdio MCP server" \
      org.opencontainers.image.source="https://github.com/jcode-works/ragmir" \
      org.opencontainers.image.url="https://ragmir.com" \
      org.opencontainers.image.documentation="https://github.com/jcode-works/ragmir/blob/main/docs/docker.md" \
      org.opencontainers.image.licenses="AGPL-3.0-only" \
      org.opencontainers.image.vendor="Jean-Baptiste Thery" \
      org.opencontainers.image.version="${RAGMIR_VERSION}" \
      io.modelcontextprotocol.server.name="io.github.jcode-works/ragmir"

# LanceDB, the storage engine, lists Transformers, ONNX Runtime, and Sharp as optional dependencies
# for embedding functions Ragmir never calls. The slim image skips ONNX Runtime's installer, which
# would download its CUDA provider on linux/amd64, and removes those packages; the full image
# installs Transformers on its own.
RUN test -n "${RAGMIR_VERSION}" \
  && ONNXRUNTIME_NODE_INSTALL=skip npm install --global --omit=dev --no-audit --no-fund \
    "@jcode.labs/ragmir@${RAGMIR_VERSION}" \
  && modules="$(npm root --global)/@jcode.labs/ragmir/node_modules" \
  && rm -rf "$modules/@huggingface" "$modules/@img" "$modules/onnxruntime-common" \
    "$modules/onnxruntime-node" "$modules/onnxruntime-web" "$modules/sharp" \
  && npm cache clean --force \
  && mkdir -p /workspace \
  && chown node:node /workspace

# Runs as node, or as any --user the host passes so files under .ragmir/ belong to the caller.
USER node
WORKDIR /workspace
ENTRYPOINT ["rgr"]
CMD ["--help"]

FROM slim AS full

# Pinned to the version the Core package is tested with. The image has no CUDA libraries, so it skips
# the CUDA provider ONNX Runtime's installer would download on linux/amd64.
ARG TRANSFORMERS_VERSION=4.3.2

USER root
# Tesseract with common European languages and Poppler for scanned PDFs and images, antiword for
# legacy .doc files: `rgr ocr setup --images --legacy-word` finds them on PATH.
RUN apt-get update \
  && apt-get install --yes --no-install-recommends \
    antiword \
    poppler-utils \
    tesseract-ocr \
    tesseract-ocr-deu \
    tesseract-ocr-eng \
    tesseract-ocr-fra \
    tesseract-ocr-ita \
    tesseract-ocr-por \
    tesseract-ocr-spa \
  && rm -rf /var/lib/apt/lists/* \
  && ONNXRUNTIME_NODE_INSTALL=skip npm install --global --omit=dev --no-audit --no-fund \
    "@huggingface/transformers@${TRANSFORMERS_VERSION}" \
  && npm cache clean --force
USER node
