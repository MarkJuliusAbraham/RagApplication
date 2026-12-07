package com.example.rag.service;

import com.example.rag.model.entity.DocumentChunkEntity;
import com.example.rag.repository.DocumentChunkRepository;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.stereotype.Component;
import java.util.HashMap;
import java.util.List;

// Turns text into embedding vectors using the configured embedding model (Gemini).
// Only chunk text that has never been embedded costs a request: a text already stored in any
// run reuses its saved vector, and a text repeated in the batch is sent once. The free tier
// counts every text as one request.
@Component
public class ChunkEmbedder {
    // The Gemini API accepts at most 100 texts per batch request.
    private static final int BATCH_SIZE = 100;

    private final EmbeddingModel model;
    private final DocumentChunkRepository chunks;

    public ChunkEmbedder(EmbeddingModel model, DocumentChunkRepository chunks) {
        this.model = model;
        this.chunks = chunks;
    }

    // Returns one vector per chunk text, in the same order.
    public List<float[]> embed(List<String> texts) {
        var vectors = new HashMap<String, float[]>();
        for (DocumentChunkEntity stored : chunks.findByTextInAndEmbeddingIsNotNull(texts)) {
            vectors.put(stored.getText(), stored.getEmbedding());
        }
        var missing = texts.stream().distinct().filter(text -> !vectors.containsKey(text)).toList();
        for (int i = 0; i < missing.size(); i += BATCH_SIZE) {
            var batch = missing.subList(i, Math.min(i + BATCH_SIZE, missing.size()));
            var embedded = model.embed(batch);
            for (int j = 0; j < batch.size(); j++) vectors.put(batch.get(j), embedded.get(j));
        }
        return texts.stream().map(vectors::get).toList();
    }

    // Embeds a question with the same model as the chunks. Questions are not stored or reused.
    public float[] embedQuestion(String question) {
        return model.embed(question);
    }
}
