package com.example.rag.service;

import com.example.rag.model.entity.DocumentChunkEntity;
import com.example.rag.repository.DocumentChunkRepository;
import com.google.genai.errors.ApiException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.embedding.Embedding;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingOptions;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import java.util.HashMap;
import java.util.List;

// Turns text into embedding vectors using the configured embedding model (Gemini).
//
// Only chunk text that has never been embedded costs a request: a text already stored in any
// run reuses its saved vector, and a text repeated in the batch is sent once. The free tier
// counts every text as one request.
//
// Gemini's free quotas are per model. When the main model's quota is used up (HTTP 429), the
// same call is repeated once with the backup model. The backup must produce the same vectors as
// the main model, or stored chunks and new questions could not be compared.
@Slf4j
@Component
public class ChunkEmbedder {
    // The Gemini API accepts at most 100 texts per batch request.
    private static final int BATCH_SIZE = 100;

    private final EmbeddingModel model;
    private final DocumentChunkRepository chunks;
    private final String backupModel;

    public ChunkEmbedder(EmbeddingModel model, DocumentChunkRepository chunks,
                         @Value("${rag.embedding.backup-model:}") String backupModel) {
        this.model = model;
        this.chunks = chunks;
        this.backupModel = backupModel;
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
            var embedded = call(batch);
            for (int j = 0; j < batch.size(); j++) vectors.put(batch.get(j), embedded.get(j));
        }
        return texts.stream().map(vectors::get).toList();
    }

    // Embeds a question with the same model as the chunks. Questions are not stored or reused.
    public float[] embedQuestion(String question) {
        return call(List.of(question)).getFirst();
    }

    private List<float[]> call(List<String> texts) {
        try {
            return model.embed(texts);
        } catch (RuntimeException exception) {
            if (backupModel.isBlank() || !isQuotaError(exception)) throw exception;
            log.warn("Embedding quota used up for the main model; using {} instead.", backupModel);
            var request = new EmbeddingRequest(texts, EmbeddingOptions.builder().model(backupModel).build());
            return model.call(request).getResults().stream().map(Embedding::getOutput).toList();
        }
    }

    private static boolean isQuotaError(Throwable exception) {
        for (Throwable cause = exception; cause != null; cause = cause.getCause()) {
            if (cause instanceof ApiException api && api.code() == 429) return true;
        }
        return false;
    }
}
