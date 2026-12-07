package com.example.rag.ingestion;

import com.example.rag.model.SplitSettings;
import com.example.rag.service.IngestionService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import jakarta.persistence.EntityManager;
import com.example.rag.TestcontainersConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static com.example.rag.model.IngestionModels.*;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class IngestionTests {
    @Autowired IngestionService service;
    @Autowired EntityManager entityManager;

    @Test
    void preservesSourcesAndRunSettings() {
        var source = new Source("fixture", "test.md", "First sentence. Second sentence.\r\n\r\nThird paragraph.");
        var first = service.ingest(new Request(new SplitSettings("paragraph", 30, 5), List.of(source)));
        assertEquals(2, first.documents().getFirst().chunks().size());
        var second = service.ingest(new Request(new SplitSettings("sentence", 30, 5), List.of(source)));
        assertEquals(3, second.documents().getFirst().chunks().size());
        assertNotEquals(first.id(), second.id());
        assertEquals("paragraph", service.get(first.id()).settings().method());
        assertEquals("fixture", service.get(first.id()).documents().getFirst().id());
        assertEquals(source.text(), service.get(first.id()).documents().getFirst().text());
        for (var chunk : second.documents().getFirst().chunks()) {
            assertEquals(chunk.text(), source.text().substring(chunk.start(), chunk.end()));
            assertEquals(768, chunk.dimensions());
            assertEquals(48, chunk.embeddingPreview().length);
        }
        // Every stored chunk has a 768-dimension vector in pgvector.
        assertEquals(3L, ((Number) entityManager.createNativeQuery("""
                SELECT count(*) FROM rag.document_chunks c JOIN rag.documents d ON d.id = c.document_id
                WHERE d.run_id = :id AND vector_dims(c.embedding) = 768""")
                .setParameter("id", second.id()).getSingleResult()).longValue());
    }

    @Test
    void embedsEachNewTextOnceAndReusesStoredVectors() {
        var text = "Reuse check alpha.\n\nReuse check beta.\n\nReuse check alpha.";
        var request = new Request(new SplitSettings("paragraph", 30, 5), List.of(new Source("reuse", "reuse.md", text)));
        int before = TestcontainersConfiguration.EMBEDDED_TEXTS.get();
        service.ingest(request);
        // Three chunks, but "alpha" appears twice, so only two texts are sent.
        assertEquals(2, TestcontainersConfiguration.EMBEDDED_TEXTS.get() - before);
        var again = service.ingest(request);
        // The same chunks again: every vector comes from the database, nothing is sent.
        assertEquals(2, TestcontainersConfiguration.EMBEDDED_TEXTS.get() - before);
        assertTrue(again.documents().getFirst().chunks().stream().allMatch(chunk -> chunk.dimensions() == 768));
    }

    @Test
    void storesRunsSplitIntoFixedCharactersAndReportsEachStage() {
        var stages = new java.util.LinkedHashMap<String, Object>();
        var run = service.ingest(new Request(new SplitSettings("characters", 10, 0),
                List.of(new Source("fixture", "test.md", "Laptops arrive in three days."))), stages::put);
        assertEquals(List.of("documents", "chunks", "embeddings", "store"), List.copyOf(stages.keySet()));
        // The chunks stage already carries the split text, before anything is embedded or saved.
        var chunked = (Run) stages.get("chunks");
        assertEquals(List.of("Laptops ar", "rive in th", "ree days."),
                chunked.documents().getFirst().chunks().stream().map(StoredChunk::text).toList());
        assertEquals(0, chunked.documents().getFirst().chunks().getFirst().dimensions());
        assertEquals("characters", run.settings().method());
        assertEquals(3, run.documents().getFirst().chunks().size());
    }

    @Test
    void deleteAllRemovesEveryRun() {
        var run = service.ingest(new Request(new SplitSettings("paragraph", 30, 5),
                List.of(new Source("fixture", "test.md", "One.\n\nTwo."))));
        service.deleteAll();
        // This test is one transaction, so drop JPA's cached copy of the run before reading it again.
        entityManager.clear();
        assertThrows(ResponseStatusException.class, () -> service.get(run.id()));
        assertEquals(0L, ((Number) entityManager.createNativeQuery("SELECT count(*) FROM rag.document_chunks")
                .getSingleResult()).longValue());
    }

    @Test
    void rejectsInvalidOverlapAndDuplicateClientIds() {
        var source = new Source("fixture", "test.txt", "One two three.");
        assertThrows(ResponseStatusException.class, () -> service.ingest(
                new Request(new SplitSettings("words", 3, 3), List.of(source))));
        assertThrows(ResponseStatusException.class, () -> service.ingest(
                new Request(new SplitSettings("paragraph", 30, 5), List.of(source, source))));
    }
}
