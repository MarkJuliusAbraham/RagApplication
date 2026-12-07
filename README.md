# RagApplication

A visual RAG demonstration with a React frontend and a Java/Spring AI backend.

- `frontend/`: Vite, React, JavaScript, pipeline visualization, and local chunking.
- `backend/`: Java 25, Spring Boot, Spring AI, Spring Data JPA/Hibernate, Lombok, and Flyway migrations.
- `compose.yaml`: persistent PostgreSQL with pgvector, plus an optional backend container.

## Frontend

```sh
cd frontend
npm install
npm run dev
```

Use `npm run build`, `npm run lint`, and `npm run preview` for production builds,
source checks, and previewing builds. The frontend uploads staged text documents when ingestion starts and displays persisted backend chunks.

## Backend in IntelliJ

From the repository root:

```powershell
docker compose up -d --wait postgres
```

Import `backend/pom.xml` in IntelliJ and run `RagBackendApplication` with a Java
25 JDK. Health: `http://localhost:8080/actuator/health`.

The backend connects to PostgreSQL and enables pgvector through Flyway. The
application schema stores documents, immutable ingestion runs, and chunks. Embedding and query execution are next.

To run the backend in Docker too:

```powershell
docker compose --profile app up -d --build
```

Containerized backend health: `http://localhost:8080/actuator/health`.
See [backend/README.md](backend/README.md) for connection settings and verification.
