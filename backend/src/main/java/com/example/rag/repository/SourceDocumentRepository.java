package com.example.rag.repository;

import com.example.rag.model.entity.SourceDocumentEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface SourceDocumentRepository extends JpaRepository<SourceDocumentEntity, UUID> {
    List<SourceDocumentEntity> findByRunIdOrderByPositionAsc(UUID runId);
}
