package com.example.rag.controller;

import com.example.rag.service.QueryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import java.util.UUID;
import static com.example.rag.model.QueryModels.*;

@RestController
@RequiredArgsConstructor
public class QueryController {
    private final QueryService service;

    // Answers a question using the chunks of one ingestion run, streaming each stage
    // as it starts and then the result (see PipelineEvents).
    @PostMapping(value = "/api/ingestion-runs/{runId}/query", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter ask(@PathVariable UUID runId, @Valid @RequestBody QueryRequest request) {
        return PipelineEvents.stream(onStage -> service.ask(runId, request, onStage));
    }
}
