package com.example.rag.repository;

import com.example.rag.model.entity.DocumentChunkEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface DocumentChunkRepository extends JpaRepository<DocumentChunkEntity, UUID> {
    List<DocumentChunkEntity> findByDocumentRunIdOrderByPositionAsc(UUID runId);

    // Stored chunks with any of these texts that already have a vector, from any run.
    List<DocumentChunkEntity> findByTextInAndEmbeddingIsNotNull(Collection<String> texts);
}
