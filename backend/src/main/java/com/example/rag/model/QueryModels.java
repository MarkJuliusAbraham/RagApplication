package com.example.rag.model;

import jakarta.validation.constraints.*;
import java.util.List;

// Data passed into and returned from the query API.
public final class QueryModels {
    private QueryModels() {}

    // A question about one ingestion run, and how many chunks to retrieve for it.
    public record QueryRequest(@NotBlank @Size(max = 1000) String question, @Min(1) @Max(10) int topK) {}

    // One retrieved chunk. documentId is the frontend clientId; chunkId is the chunk's position.
    // score is the cosine similarity to the question (1 = same direction).
    public record Match(String documentId, String documentName, int chunkId, String text, double score) {}

    // Everything each pipeline stage produced, so the UI can show every step.
    public record QueryResult(String question, int dimensions, float[] queryVectorPreview,
                              List<Match> matches, String prompt, String answer, String model) {}
}
