package com.example.rag.query;

import com.example.rag.model.SplitSettings;
import com.example.rag.service.IngestionService;
import com.example.rag.service.QueryService;
import com.example.rag.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.UUID;
import static com.example.rag.model.IngestionModels.*;
import static com.example.rag.model.QueryModels.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class QueryTests {
    @Autowired IngestionService ingestion;
    @Autowired QueryService queries;

    @Test
    void retrievesTheClosestChunksAndAnswersFromThem() {
        var run = ingestion.ingest(new Request(new SplitSettings("paragraph", 30, 5), List.of(new Source("doc", "policy.md",
                "Employees get 25 vacation days.\n\nLaptops arrive in three days.\n\nThe office opens at nine."))));

        // The fake embedding model gives identical text an identical vector, so asking with a
        // chunk's exact text must rank that chunk first with a similarity of 1.
        var stages = new java.util.LinkedHashMap<String, Object>();
        var result = queries.ask(run.id(), new QueryRequest("Laptops arrive in three days.", 2), stages::put);

        // Each stage reports its own output as soon as it finishes.
        assertEquals(List.of("question", "retrieve", "prompt", "answer"), List.copyOf(stages.keySet()));
        assertEquals(java.util.Map.of("prompt", result.prompt()), stages.get("prompt"));

        assertEquals(2, result.matches().size());
        var top = result.matches().getFirst();
        assertEquals("Laptops arrive in three days.", top.text());
        assertEquals("doc", top.documentId());
        assertEquals(2, top.chunkId());
        assertEquals(1.0, top.score(), 1e-4);
        assertTrue(top.score() >= result.matches().get(1).score());

        assertEquals(768, result.dimensions());
        assertEquals(48, result.queryVectorPreview().length);
        assertTrue(result.prompt().contains("[1] (policy.md · chunk 02)"));
        assertTrue(result.prompt().contains("Question: Laptops arrive in three days."));
        assertEquals(TestcontainersConfiguration.FAKE_ANSWER, result.answer());
    }

    @Test
    void rejectsQuestionsAboutRunsWithoutChunks() {
        assertThrows(ResponseStatusException.class,
                () -> queries.ask(UUID.randomUUID(), new QueryRequest("Anything?", 3)));
    }
}
