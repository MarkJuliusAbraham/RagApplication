# RAG backend

Java 21+, Spring Boot 4.1.3, Spring AI 2.0.3, PostgreSQL 17 with pgvector 0.8.7.

## IntelliJ setup

1. From the repository root, run `docker compose up -d --wait postgres`.
2. Import `backend/pom.xml` in IntelliJ and select a Java 21+ JDK.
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

Flyway enables pgvector and creates `rag.documents`, `rag.ingestion_runs`,
`rag.ingestion_documents`, and `rag.document_chunks`. Sources are deduplicated
by filename and content. Chunks reference their source and immutable ingestion
run. The nullable `embedding` column is reserved for later model integration.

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

Spring reads `DB_URL`, `DB_USER`, `DB_PASSWORD`, and `PORT` from IntelliJ run
configuration environment variables. Defaults work with the provided Compose setup.

Compose supports `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_PORT`, and `BACKEND_PORT`.
Copy `.env.example` to `.env` at the repository root to override Compose values.
IntelliJ does not automatically load that `.env`; set corresponding backend
variables in its run configuration. For example, a custom database port requires
updating `DB_URL` to match.

## Verification

Start PostgreSQL first, then run tests from IntelliJ or:

```powershell
cd backend
.\mvnw.cmd --batch-mode --no-transfer-progress verify
```

Tests check the running HTTP health endpoint, JDBC connectivity, the pgvector
extension, and the migrated schema. They require the configured PostgreSQL database.

## Document ingestion

Open the frontend Documents stage and use **Add documents** to select UTF-8
Markdown or plain-text files. These files remain staged locally until **Start
ingestion** is clicked in the centralized configuration panel.

The frontend posts source text and captured settings to the backend. One database
transaction stores the sources, run configuration, and generated chunks. An error
rolls back the entire batch. Completion means **CHUNKED**, not embedded.

- `POST /api/ingestion-runs`: JSON body containing a UUID `id`, `settings`
  (`method`: paragraph/sentence/words, `size`, `overlap`), and `documents`
  (`clientId`, `name`, `text`). Returns the persisted run and chunk results.
- `GET /api/ingestion-runs/{id}`: restores a run and its document/chunk results.

A repeated run ID with identical payload is safe to retry; different content with
that ID returns 409. New run IDs retain previous runs and reuse unchanged source
records. Limits: 20 documents, 200,000 UTF-16 characters each, and 20,000 chunks
per batch. Word chunk sizes are 1–2,000, with overlap strictly smaller than size.
Sentence splitting uses punctuation heuristics, not a language-aware tokenizer.
Source offsets use UTF-16 units with an exclusive end, matching JavaScript strings.

The Vite development/preview server proxies `/api` to `http://localhost:8080`.
An optional `BACKEND_URL` environment variable changes this target. Restart the
IntelliJ application after pulling backend changes; Flyway applies migrations.

The browser remembers the last completed run ID and restores it on reload.
Pending files are not persisted until ingestion. Different browsers can retrieve
an existing run through its API URL; there is no run-history UI yet.

## Spring AI scope

Spring AI RAG and pgvector libraries are available, but a model is not configured.
Ingestion now performs real document persistence and splitting. Embeddings remain
null. The Query Pipeline retains its separately labeled sample demonstration.
A real embedding model and dimension-specific indexing are the next steps.
