# RAG backend

Java 25, Spring Boot 4.1.3, Spring AI 2.0.3, PostgreSQL 17 with pgvector 0.8.7.

## IntelliJ setup

1. From the repository root, run `docker compose up -d --wait postgres`.
2. Import `backend/pom.xml` in IntelliJ and select a Java 25 JDK.
3. Run `com.example.rag.RagBackendApplication`.

The backend connects to the Docker database and runs Flyway migrations at startup.
Restart any already-running IntelliJ instance of the backend after importing changes.

Backend health: `http://localhost:8080/actuator/health`. This includes database connectivity.

## Database

Local development defaults:

| Setting | Value |
| --- | --- |
| Host | localhost |
| Port | 5432 |
| Database | rag |
| Username | rag |
| Password | rag_local |

Use the same details in IntelliJ's Database tool window.
Compose binds PostgreSQL to loopback and persists it in the `pgvector-data` volume.
`docker compose down` stops containers while preserving data.

Flyway enables pgvector and creates `rag.ingestion_runs`, `rag.documents` and
`rag.document_chunks`. Each run owns its documents, and each chunk stores its
text and a `vector(768)` embedding.

Verify from the repository root:

```powershell
docker compose exec postgres psql -U rag -d rag -c "SELECT extversion FROM pg_extension WHERE extname = 'vector';"
```

## Optional fully containerized backend

```powershell
docker compose --profile app up -d --build
```

The containerized backend is available at `http://localhost:8080/actuator/health`
and uses the same port as IntelliJ. Run one backend instance at a time.

## Configuration

Put settings in `.env` at the repository root (copy `.env.example`; git ignores
`.env`). Both Compose and the backend read it, so IntelliJ needs no extra setup.

- `GEMINI_API_KEY`: Google Gemini API key used for embeddings
  (create one at https://aistudio.google.com/apikey). Restart the backend after
  changing it. Without a valid key, ingestion fails with a message asking for it.
- `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_PORT`, `BACKEND_PORT`: database and port
  settings. A custom database port also needs `DB_URL` updated to match.

## Verification

Start Docker Desktop, then run tests from IntelliJ or:

```powershell
cd backend
.\mvnw.cmd --batch-mode --no-transfer-progress verify
```

Tests use isolated pgvector PostgreSQL containers through Spring Boot service
connections. They check HTTP health, JPA persistence, run settings,
chunk offsets and stored embeddings. A fake embedding model replaces Gemini in
tests, so no API key or network is needed. Docker Desktop must be running; the development
database does not need to be started and is not used by tests.

## Document ingestion

Open the frontend Documents stage and use **Add documents** to select UTF-8
Markdown or plain-text files. These files remain staged locally until **Start
ingestion** is clicked in the centralized configuration panel.

The frontend posts source text and captured settings to the backend. The backend
splits every document, embeds every chunk with `gemini-embedding-2` (768
dimensions), and then stores the run, documents, chunks and vectors in one
transaction. If splitting or embedding fails, nothing is saved.

- `POST /api/ingestion-runs`: JSON body containing `settings`
  (`method`: paragraph/sentence/words, `size`, `overlap`) and `documents`
  (`clientId`, `name`, `text`). Returns the saved run, with a server-generated
  `id`, and its chunk results.
- `GET /api/ingestion-runs/{id}`: restores a run and its document/chunk results.

Every POST creates a new run with its own copy of the documents. Limits: 20 documents, 200,000 UTF-16 characters each, and 20,000 chunks
per batch. Word chunk sizes are 1–2,000, with overlap strictly smaller than size.
Sentence splitting uses punctuation heuristics, not a language-aware tokenizer.
Source offsets use UTF-16 units with an exclusive end, matching JavaScript strings.

The Vite development/preview server proxies `/api` to `http://localhost:8080`.
An optional `BACKEND_URL` environment variable changes this target. Restart the
IntelliJ application after pulling backend changes; Flyway applies migrations.

The browser remembers the last completed run ID and restores it on reload.
Pending files are not persisted until ingestion. Different browsers can retrieve
an existing run through its API URL; there is no run-history UI yet.

## Query pipeline

`POST /api/ingestion-runs/{runId}/query` with `{ "question": "...", "topK": 3 }`
(top K from 1 to 10) runs four stages in `service/QueryService`, one Spring AI
component per stage:

1. **Embed**: `EmbeddingModel` (`gemini-embedding-2`, 768 dimensions) embeds the question.
2. **Retrieve**: `ChunkRetriever`, a Spring AI `DocumentRetriever`, ranks the run's
   chunks by pgvector cosine distance (`<=>`). The score is `1 - distance`.
3. **Augment**: `ContextualQueryAugmenter` puts the numbered chunks and the question into one prompt.
4. **Generate**: `ChatClient` sends the prompt to `gemini-3.5-flash-lite`.

The result holds every stage's output (vector preview, matches, prompt, answer
and model name), so the UI can show each step. Flash-Lite answers in about a
second; `gemini-3.8-flash` took 40–100 seconds (or returned 503 "high demand")
on the free tier, so it is not used. Change the model with
`spring.ai.google.genai.chat.options.model`.

## Progress events

Both `POST /api/ingestion-runs` and the query endpoint answer with Server-Sent
Events (`PipelineEvents`), so the UI can show each stage's results as soon as it finishes:
`event: stage` with `{"id", "output"}` as each stage finishes (`documents`, `chunks`,
`embeddings`, `store` or `question`, `retrieve`, `prompt`, `answer`), then one `event: result`
with the JSON result, or `event: error` with `{"detail": ...}`. Invalid request
bodies still get a normal 400 problem detail.

## Spring AI scope

Spring AI's Google GenAI starters provide the embedding and chat models, and
`spring-ai-rag` provides the retriever and augmenter interfaces. Tests replace
both models with deterministic fakes, so they need no API key.

## Java development tools

The project follows the CaseRoute toolchain: Java 25, Spring Data JPA/Hibernate,
Lombok (with Maven annotation processing), Spring Boot DevTools, Flyway, and
PostgreSQL Testcontainers. Reload the Maven project in IntelliJ after dependency
changes and use JDK 25 as the project SDK.

Code is split into layers under `com.example.rag`:

- `controller/`: REST endpoints, Server-Sent Events (`PipelineEvents`) and error responses.
- `service/`: the ingestion and query pipelines, the embedder and the retriever.
  `service/chunking/` holds the splitter and its resolver; one class per split
  method lives in `service/chunking/strategies/` (strategy pattern).
- `repository/`: Spring Data repositories, plus `IngestionRepository`, which saves
  and loads a whole run.
- `model/`: API records and pipeline data (`Chunk`, `SplitSettings`, `DocumentDraft`).
  JPA entities live in `model/entity/`.

All persistence uses JPA. Flyway owns the schema; Hibernate validates it and does not generate tables.
