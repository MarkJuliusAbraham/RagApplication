package com.example.rag.model.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import java.util.UUID;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(name = "ingestion_runs", schema = "rag")
public class IngestionRunEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID) private UUID id;
    @Column(name = "splitting_method", nullable = false, length = 20, updatable = false) private String method;
    @Column(name = "chunk_size", nullable = false, updatable = false) private int size;
    @Column(name = "overlap_words", nullable = false, updatable = false) private int overlap;

    public IngestionRunEntity(String method, int size, int overlap) {
        this.method = method;
        this.size = size;
        this.overlap = overlap;
    }
}
