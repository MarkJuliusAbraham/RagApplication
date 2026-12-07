package com.example.rag.model.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Array;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.util.UUID;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(name = "document_chunks", schema = "rag")
public class DocumentChunkEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID) private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "document_id", updatable = false) private SourceDocumentEntity document;
    @Column(nullable = false, updatable = false) private int position;
    @Column(name = "start_offset", nullable = false, updatable = false) private int start;
    @Column(name = "end_offset", nullable = false, updatable = false) private int end;
    @Column(name = "chunk_text", nullable = false, columnDefinition = "text", updatable = false) private String text;
    // The chunk's embedding vector. Null only for runs saved before embeddings existed.
    @JdbcTypeCode(SqlTypes.VECTOR) @Array(length = 768)
    @Column(updatable = false) private float[] embedding;

    public DocumentChunkEntity(SourceDocumentEntity document, int position, int start, int end, String text, float[] embedding) {
        this.document = document;
        this.position = position;
        this.start = start;
        this.end = end;
        this.text = text;
        this.embedding = embedding;
    }
}
