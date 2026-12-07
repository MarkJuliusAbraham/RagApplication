package com.example.rag.controller;

import com.example.rag.service.IngestionService;
import lombok.RequiredArgsConstructor;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import java.util.UUID;
import static com.example.rag.model.IngestionModels.*;

@RestController
@RequestMapping("/api/ingestion-runs")
@RequiredArgsConstructor
public class IngestionController {
    private final IngestionService service;

    // Streams each stage as it starts, then the stored run (see PipelineEvents).
    @PostMapping(produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter ingest(@Valid @RequestBody Request request) {
        return PipelineEvents.stream(onStage -> service.ingest(request, onStage));
    }

    @GetMapping("/{id}")
    public Run get(@PathVariable UUID id) { return service.get(id); }

    // Deletes every run, document and chunk, so chunking can be tried again from a clean slate.
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAll() { service.deleteAll(); }
}
