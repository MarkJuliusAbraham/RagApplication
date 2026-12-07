package com.example.rag.model.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import java.util.UUID;

// One submitted document within a run. clientId is the frontend's ID for it.
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(name = "documents", schema = "rag")
public class SourceDocumentEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID) private UUID id;
    // The ID of the run this document belongs to.
    @Column(name = "run_id", nullable = false, updatable = false) private UUID runId;
    @Column(name = "client_id", nullable = false, length = 100, updatable = false) private String clientId;
    @Column(nullable = false, updatable = false) private int position;
    @Column(nullable = false, updatable = false) private String filename;
    @Column(name = "original_text", nullable = false, columnDefinition = "text", updatable = false) private String text;

    public SourceDocumentEntity(UUID runId, String clientId, int position, String filename, String text) {
        this.runId = runId;
        this.clientId = clientId;
        this.position = position;
        this.filename = filename;
        this.text = text;
    }
}
