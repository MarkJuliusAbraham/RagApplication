package com.example.rag.ingestion;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;
import static com.example.rag.ingestion.IngestionModels.*;

@RestController
@RequestMapping("/api/ingestion-runs")
public class IngestionController {
    private final IngestionService service;

    public IngestionController(IngestionService service) { this.service = service; }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Run ingest(@Valid @RequestBody Request request) { return service.ingest(request); }

    @GetMapping("/{id}")
    public Run get(@PathVariable UUID id) { return service.get(id); }
}
