package com.example.rag.controller;

import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import java.io.IOException;
import java.util.Map;
import java.util.function.BiConsumer;
import java.util.function.Function;

// Runs a pipeline in the background and streams its progress as Server-Sent Events,
// so the UI can show each stage's results as soon as that stage finishes:
//   event: stage   data: {"id": "<stage>", "output": {...}}  sent as each stage finishes
//   event: result  data: <JSON result>                       sent once at the end
//   event: error   data: {"detail": "<message>"}             sent instead of a result
public final class PipelineEvents {
    private PipelineEvents() {}

    public static <T> SseEmitter stream(Function<BiConsumer<String, Object>, T> pipeline) {
        var emitter = new SseEmitter(180_000L);
        Thread.startVirtualThread(() -> {
            try {
                T result = pipeline.apply((stage, output) -> send(emitter, "stage", Map.of("id", stage, "output", output)));
                send(emitter, "result", result);
            } catch (ResponseStatusException exception) {
                send(emitter, "error", Map.of("detail", exception.getReason()));
            } catch (RuntimeException exception) {
                send(emitter, "error", Map.of("detail", "Unexpected error: " + exception.getMessage()));
            }
            emitter.complete();
        });
        return emitter;
    }

    private static void send(SseEmitter emitter, String event, Object data) {
        try {
            emitter.send(SseEmitter.event().name(event).data(data));
        } catch (IOException | IllegalStateException clientGone) {
            // The browser closed the connection; the pipeline still finishes on the server.
        }
    }
}
