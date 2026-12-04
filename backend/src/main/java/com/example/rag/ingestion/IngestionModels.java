package com.example.rag.ingestion;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class IngestionModels {
    private IngestionModels() {}

    public record Settings(
            @NotNull @Pattern(regexp = "paragraph|sentence|words") String method,
            @Min(1) @Max(2000) int size,
            @Min(0) @Max(1999) int overlap) {}

    public record Source(
            @NotBlank @Size(max = 100) String clientId,
            @NotBlank @Size(max = 255) String name,
            @NotBlank @Size(max = 200_000) String text) {}

    public record Request(@NotNull UUID id, @NotNull @Valid Settings settings,
                          @NotEmpty @Size(max = 20) List<@NotNull @Valid Source> documents) {}

    public record Chunk(UUID persistedId, int id, int start, int end, String text, int words) {}
    public record Document(UUID persistedId, String id, String name, String text, List<Chunk> chunks) {}
    public record Run(UUID id, String status, Settings settings, Instant createdAt, List<Document> documents) {}
}
