package com.example.rag.model;

import java.util.ArrayList;
import java.util.List;
import static com.example.rag.model.IngestionModels.*;

// One document as it moves through the ingestion pipeline. Each stage returns a new draft:
// splitting fills in chunks, embedding fills in vectors. vectors.get(i) belongs to chunks.get(i).
public record DocumentDraft(Source source, List<Chunk> chunks, List<float[]> vectors) {

    public static DocumentDraft of(Source source) {
        return new DocumentDraft(source, List.of(), List.of());
    }

    public DocumentDraft withChunks(List<Chunk> chunks) {
        return new DocumentDraft(source, chunks, List.of());
    }

    public DocumentDraft withVectors(List<float[]> vectors) {
        return new DocumentDraft(source, chunks, vectors);
    }

    public List<String> chunkTexts() {
        return chunks.stream().map(Chunk::text).toList();
    }

    // The document as the API shows it so far. Chunks not embedded yet have no vector.
    public Document toDocument() {
        var stored = new ArrayList<StoredChunk>();
        for (int i = 0; i < chunks.size(); i++) {
            stored.add(StoredChunk.of(chunks.get(i), i < vectors.size() ? vectors.get(i) : null));
        }
        return new Document(source.clientId(), source.name(), source.text(), stored);
    }
}
