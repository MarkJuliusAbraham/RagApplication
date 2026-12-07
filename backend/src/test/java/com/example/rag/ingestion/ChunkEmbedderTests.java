package com.example.rag.ingestion;

import com.example.rag.repository.DocumentChunkRepository;
import com.example.rag.service.ChunkEmbedder;
import com.google.genai.errors.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.Embedding;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.ai.embedding.EmbeddingResponse;
import java.util.ArrayList;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;

class ChunkEmbedderTests {
    // A model whose main quota is used up: every request answers 429 unless it names the backup.
    private final List<String> modelsCalled = new ArrayList<>();
    private final EmbeddingModel quotaExhausted = new EmbeddingModel() {
        @Override
        public EmbeddingResponse call(EmbeddingRequest request) {
            String model = request.getOptions() == null ? null : request.getOptions().getModel();
            modelsCalled.add(model);
            if (!"backup-model".equals(model)) throw new ApiException(429, "RESOURCE_EXHAUSTED", "Quota exceeded");
            var embeddings = new ArrayList<Embedding>();
            for (int i = 0; i < request.getInstructions().size(); i++) embeddings.add(new Embedding(new float[] {i}, i));
            return new EmbeddingResponse(embeddings);
        }

        @Override
        public float[] embed(Document document) {
            throw new UnsupportedOperationException();
        }
    };
    private final DocumentChunkRepository noStoredChunks = mock(DocumentChunkRepository.class);

    @Test
    void usesTheBackupModelWhenTheMainQuotaIsUsedUp() {
        var embedder = new ChunkEmbedder(quotaExhausted, noStoredChunks, "backup-model");
        assertEquals(2, embedder.embed(List.of("first", "second")).size());
        assertEquals(1, embedder.embedQuestion("a question").length);
        assertEquals("backup-model", modelsCalled.getLast());
    }

    @Test
    void reportsTheQuotaErrorWhenNoBackupIsSet() {
        var embedder = new ChunkEmbedder(quotaExhausted, noStoredChunks, "");
        var error = assertThrows(ApiException.class, () -> embedder.embed(List.of("first")));
        assertEquals(429, error.code());
    }
}
