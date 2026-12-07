package com.example.rag.service;

import org.springframework.ai.document.Document;
import org.springframework.ai.rag.Query;
import org.springframework.ai.rag.retrieval.search.DocumentRetriever;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.UUID;

// Spring AI DocumentRetriever over our own pgvector table: returns the run's chunks closest to the
// question's vector. The question vector, run ID and top K travel in the Query's context.
@Component
public class ChunkRetriever implements DocumentRetriever {
    public static final String RUN_ID = "runId";
    public static final String TOP_K = "topK";
    public static final String QUERY_VECTOR = "queryVector";

    // <=> is pgvector's cosine distance; 1 - distance is the cosine similarity shown as the score.
    private static final String SEARCH = """
            SELECT d.client_id, d.filename, c.position, c.chunk_text,
                   1 - (c.embedding <=> CAST(? AS public.vector)) AS score
            FROM rag.document_chunks c JOIN rag.documents d ON d.id = c.document_id
            WHERE d.run_id = ? AND c.embedding IS NOT NULL
            ORDER BY c.embedding <=> CAST(? AS public.vector)
            LIMIT ?""";

    private final JdbcTemplate jdbc;

    public ChunkRetriever(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<Document> retrieve(Query query) {
        String vector = Arrays.toString((float[]) query.context().get(QUERY_VECTOR));
        UUID runId = (UUID) query.context().get(RUN_ID);
        int topK = (int) query.context().get(TOP_K);
        return jdbc.query(SEARCH, (row, i) -> Document.builder()
                .text(row.getString("chunk_text"))
                .metadata(Map.of(
                        "documentId", row.getString("client_id"),
                        "documentName", row.getString("filename"),
                        "chunkId", row.getInt("position")))
                .score(row.getDouble("score"))
                .build(), vector, runId, vector, topK);
    }
}
