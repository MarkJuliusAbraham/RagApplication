package com.example.rag.service;

import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.stereotype.Component;
import java.util.ArrayList;
import java.util.List;

// Turns chunk texts into embedding vectors using the configured embedding model (Gemini).
@Component
public class ChunkEmbedder {
    // The Gemini API accepts at most 100 texts per batch request.
    private static final int BATCH_SIZE = 100;

    private final EmbeddingModel model;

    public ChunkEmbedder(EmbeddingModel model) {
        this.model = model;
    }

    // Returns one vector per text, in the same order.
    public List<float[]> embed(List<String> texts) {
        var vectors = new ArrayList<float[]>(texts.size());
        for (int i = 0; i < texts.size(); i += BATCH_SIZE) {
            vectors.addAll(model.embed(texts.subList(i, Math.min(i + BATCH_SIZE, texts.size()))));
        }
        return vectors;
    }
}
