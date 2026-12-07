package com.example.rag.service;

import com.example.rag.model.DocumentDraft;
import com.example.rag.model.SplitSettings;
import com.example.rag.repository.IngestionRepository;
import com.example.rag.service.chunking.DocumentSplitter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.function.BiConsumer;
import static com.example.rag.model.IngestionModels.*;

// Document → chunks → vectors → pgvector. Each stage turns the list of drafts into a new one.
@Service
@RequiredArgsConstructor
public class IngestionService {
    private static final int MAX_CHUNKS = 20_000;

    private final IngestionRepository repository;
    private final DocumentSplitter splitter;
    private final ChunkEmbedder embedder;

    public Run ingest(Request request) {
        return ingest(request, (stage, output) -> {});
    }

    // onStage receives each stage as it finishes (documents, chunks, embeddings, store),
    // with what the run looks like at that point.
    @Transactional
    public Run ingest(Request request, BiConsumer<String, Object> onStage) {
        validate(request);
        var settings = request.settings();
        var documents = request.documents().stream().map(DocumentDraft::of).toList();
        onStage.accept("documents", preview(settings, documents));

        // 1. Split each document into chunks, using the strategy the settings name.
        documents = documents.stream()
                .map(document -> document.withChunks(splitter.split(document.source().text(), settings)))
                .toList();
        checkChunkLimit(documents);
        onStage.accept("chunks", preview(settings, documents));

        // 2. Embed every chunk before anything is saved, so a model failure stores nothing.
        documents = documents.stream()
                .map(document -> document.withVectors(embed(document.chunkTexts())))
                .toList();
        onStage.accept("embeddings", preview(settings, documents));

        // 3. Save the run, its documents, and their chunks with vectors.
        var run = get(repository.save(settings, documents));
        onStage.accept("store", run);
        return run;
    }

    @Transactional(readOnly = true)
    public Run get(UUID id) {
        return repository.findRun(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ingestion run not found."));
    }

    @Transactional
    public void deleteAll() { repository.deleteAll(); }

    // A run that is not saved yet, so it has no ID.
    private static Run preview(SplitSettings settings, List<DocumentDraft> documents) {
        return new Run(null, settings, documents.stream().map(DocumentDraft::toDocument).toList());
    }

    private static void validate(Request request) {
        if (request.settings().overlap() >= request.settings().size()) badRequest("Overlap must be smaller than chunk size.");
        var clientIds = new HashSet<String>();
        for (var source : request.documents()) {
            String name = source.name().toLowerCase(Locale.ROOT);
            if (!(name.endsWith(".md") || name.endsWith(".txt"))) badRequest("Only .md and .txt files are supported.");
            if (source.text().indexOf('\0') >= 0) badRequest("Documents must contain text, not binary data.");
            if (!clientIds.add(source.clientId())) badRequest("Duplicate documents in the batch.");
        }
    }

    private static void checkChunkLimit(List<DocumentDraft> documents) {
        int total = documents.stream().mapToInt(document -> document.chunks().size()).sum();
        if (total > MAX_CHUNKS) badRequest("The batch exceeds 20,000 chunks. Increase the chunk size.");
    }

    private List<float[]> embed(List<String> texts) {
        try {
            return embedder.embed(texts);
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "The embedding model failed: " + exception.getMessage() + " Check that GEMINI_API_KEY is set.", exception);
        }
    }

    private static void badRequest(String message) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message); }
}
