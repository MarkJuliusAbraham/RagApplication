package com.example.rag.repository;

import com.example.rag.model.Chunk;
import com.example.rag.model.DocumentDraft;
import com.example.rag.model.SplitSettings;
import com.example.rag.model.entity.DocumentChunkEntity;
import com.example.rag.model.entity.IngestionRunEntity;
import com.example.rag.model.entity.SourceDocumentEntity;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import static com.example.rag.model.IngestionModels.*;

@Repository
@RequiredArgsConstructor
public class IngestionRepository {
    private static final Pattern WORD = Pattern.compile("\\S+", Pattern.UNICODE_CHARACTER_CLASS);
    private final IngestionRunRepository runs;
    private final SourceDocumentRepository documents;
    private final DocumentChunkRepository chunks;

    // Children first, so foreign keys are never violated.
    public void deleteAll() {
        chunks.deleteAllInBatch();
        documents.deleteAllInBatch();
        runs.deleteAllInBatch();
    }

    // Saves the run, then each document with its chunks and their vectors. Returns the run's new ID.
    public UUID save(SplitSettings settings, List<DocumentDraft> drafts) {
        UUID runId = runs.save(new IngestionRunEntity(settings.method(), settings.size(), settings.overlap())).getId();
        for (int position = 0; position < drafts.size(); position++) {
            var draft = drafts.get(position);
            var source = draft.source();
            var document = documents.save(new SourceDocumentEntity(runId, source.clientId(), position, source.name(), source.text()));
            var entities = new ArrayList<DocumentChunkEntity>();
            for (int i = 0; i < draft.chunks().size(); i++) {
                var chunk = draft.chunks().get(i);
                entities.add(new DocumentChunkEntity(document, chunk.id(), chunk.start(), chunk.end(), chunk.text(), draft.vectors().get(i)));
            }
            chunks.saveAll(entities);
        }
        return runId;
    }

    public Optional<Run> findRun(UUID id) {
        return runs.findById(id).map(run -> {
            var byDocument = chunks.findByDocumentRunIdOrderByPositionAsc(id).stream()
                    .collect(Collectors.groupingBy(chunk -> chunk.getDocument().getId()));
            var results = documents.findByRunIdOrderByPositionAsc(id).stream().map(document -> {
                var documentChunks = byDocument.getOrDefault(document.getId(), List.of()).stream().map(chunk ->
                        StoredChunk.of(new Chunk(chunk.getPosition(), chunk.getStart(), chunk.getEnd(), chunk.getText(),
                                (int) WORD.matcher(chunk.getText()).results().count()), chunk.getEmbedding())).toList();
                return new Document(document.getClientId(), document.getFilename(), document.getText(), documentChunks);
            }).toList();
            return new Run(run.getId(), new SplitSettings(run.getMethod(), run.getSize(), run.getOverlap()), results);
        });
    }
}
