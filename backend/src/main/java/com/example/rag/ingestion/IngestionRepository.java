package com.example.rag.ingestion;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import static com.example.rag.ingestion.IngestionModels.*;

@Repository
public class IngestionRepository {
    private final JdbcClient jdbc;

    public IngestionRepository(JdbcClient jdbc) { this.jdbc = jdbc; }

    public boolean createRun(Request request, String fingerprint) {
        return jdbc.sql("""
                INSERT INTO rag.ingestion_runs(id, request_fingerprint, splitting_method, chunk_size, overlap_words, status)
                VALUES (:id, :fingerprint, :method, :size, :overlap, 'CHUNKED') ON CONFLICT(id) DO NOTHING
                """).param("id", request.id()).param("fingerprint", fingerprint)
                .param("method", request.settings().method()).param("size", request.settings().size())
                .param("overlap", request.settings().overlap()).update() == 1;
    }

    public String fingerprint(UUID id) {
        return jdbc.sql("SELECT request_fingerprint FROM rag.ingestion_runs WHERE id = :id")
                .param("id", id).query(String.class).single();
    }

    public UUID saveSource(Source source, String fingerprint) {
        // The source is shared by runs; rerunning does not duplicate its text.
        jdbc.sql("""
                INSERT INTO rag.documents(id, fingerprint, filename, content_type, original_text)
                VALUES (:id, :fingerprint, :name, :type, :text) ON CONFLICT(fingerprint) DO NOTHING
                """).param("id", UUID.randomUUID()).param("fingerprint", fingerprint)
                .param("name", source.name()).param("type", source.name().toLowerCase().endsWith(".md") ? "text/markdown" : "text/plain")
                .param("text", source.text()).update();
        return jdbc.sql("SELECT id FROM rag.documents WHERE fingerprint = :fingerprint")
                .param("fingerprint", fingerprint).query(UUID.class).single();
    }

    public void saveChunks(UUID runId, UUID documentId, Source source, int position, List<Chunk> chunks) {
        jdbc.sql("INSERT INTO rag.ingestion_documents(run_id, document_id, client_id, position) VALUES (?, ?, ?, ?)")
                .params(runId, documentId, source.clientId(), position).update();
        for (var chunk : chunks) {
            jdbc.sql("""
                    INSERT INTO rag.document_chunks(id, run_id, document_id, position, start_offset, end_offset, chunk_text)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """).params(chunk.persistedId(), runId, documentId, chunk.id(), chunk.start(), chunk.end(), chunk.text()).update();
        }
    }

    public Optional<Run> findRun(UUID id) {
        return jdbc.sql("SELECT * FROM rag.ingestion_runs WHERE id = :id").param("id", id)
                .query((rs, row) -> new Run(id, rs.getString("status"),
                        new Settings(rs.getString("splitting_method"), rs.getInt("chunk_size"), rs.getInt("overlap_words")),
                        rs.getTimestamp("created_at").toInstant(), documents(id))).optional();
    }

    private List<Document> documents(UUID runId) {
        return jdbc.sql("""
                SELECT d.*, rd.client_id FROM rag.documents d JOIN rag.ingestion_documents rd ON rd.document_id = d.id
                WHERE rd.run_id = :id ORDER BY rd.position
                """).param("id", runId).query((rs, row) -> {
                    var documentId = rs.getObject("id", UUID.class);
                    return new Document(documentId, rs.getString("client_id"), rs.getString("filename"),
                            rs.getString("original_text"), chunks(runId, documentId));
                }).list();
    }

    private List<Chunk> chunks(UUID runId, UUID documentId) {
        return jdbc.sql("""
                SELECT * FROM rag.document_chunks WHERE run_id = :run AND document_id = :document ORDER BY position
                """).param("run", runId).param("document", documentId).query((rs, row) -> {
                    String text = rs.getString("chunk_text");
                    return new Chunk(rs.getObject("id", UUID.class), rs.getInt("position"), rs.getInt("start_offset"),
                            rs.getInt("end_offset"), text, text.strip().split("\\s+").length);
                }).list();
    }
}
