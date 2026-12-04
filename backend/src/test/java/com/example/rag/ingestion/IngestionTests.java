package com.example.rag.ingestion;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static com.example.rag.ingestion.IngestionModels.*;

@SpringBootTest
@Transactional
class IngestionTests {
    @Autowired IngestionService service;
    @Autowired DocumentSplitter splitter;
    @Autowired JdbcClient jdbc;

    @Test
    void preservesSourcesAndRunSettingsAndReusesDocumentsAcrossRuns() {
        var source = new Source("fixture", "test-" + UUID.randomUUID() + ".md", "First sentence. Second sentence.\r\n\r\nThird paragraph.");
        var request = new Request(UUID.randomUUID(), new Settings("paragraph", 30, 5), List.of(source));
        var first = service.ingest(request);
        assertEquals(2, first.documents().getFirst().chunks().size());
        assertEquals(first, service.ingest(request));
        var second = service.ingest(new Request(UUID.randomUUID(), new Settings("sentence", 30, 5), List.of(source)));
        assertEquals(3, second.documents().getFirst().chunks().size());
        assertEquals(first.documents().getFirst().persistedId(), second.documents().getFirst().persistedId());
        assertEquals("paragraph", service.get(first.id()).settings().method());
        assertEquals(source.text(), service.get(first.id()).documents().getFirst().text());
        for (var chunk : second.documents().getFirst().chunks()) {
            assertEquals(chunk.text(), source.text().substring(chunk.start(), chunk.end()));
        }
        assertEquals(0, jdbc.sql("SELECT count(*) FROM rag.document_chunks WHERE run_id = ? AND embedding IS NOT NULL")
                .param(second.id()).query(Integer.class).single());
    }

    @Test
    void fixedWordChunksOverlapAndRetainUtf16Offsets() {
        var text = "one 😀 two three four five six seven";
        var chunks = splitter.split(text, new Settings("words", 4, 2));
        assertEquals(List.of("one 😀 two three", "two three four five", "four five six seven"), chunks.stream().map(Chunk::text).toList());
        for (var chunk : chunks) assertEquals(chunk.text(), text.substring(chunk.start(), chunk.end()));
    }

    @Test
    void rejectsInvalidOverlapAndReusedIdsWithDifferentSettings() {
        var source = new Source("fixture", "test.txt", "One two three.");
        assertThrows(ResponseStatusException.class, () -> service.ingest(
                new Request(UUID.randomUUID(), new Settings("words", 3, 3), List.of(source))));
        var id = UUID.randomUUID();
        service.ingest(new Request(id, new Settings("paragraph", 30, 5), List.of(source)));
        assertThrows(ResponseStatusException.class, () -> service.ingest(
                new Request(id, new Settings("sentence", 30, 5), List.of(source))));
    }
}
