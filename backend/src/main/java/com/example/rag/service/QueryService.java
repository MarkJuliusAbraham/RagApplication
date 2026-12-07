package com.example.rag.service;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.chat.prompt.PromptTemplate;
import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.rag.Query;
import org.springframework.ai.rag.generation.augmentation.ContextualQueryAugmenter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.BiConsumer;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import static com.example.rag.model.QueryModels.*;

// The query pipeline, one Spring AI component per stage:
// embed the question -> retrieve similar chunks -> augment the prompt -> generate the answer.
@Service
public class QueryService {
    private static final int VECTOR_PREVIEW = 48;

    // {context} and {query} are filled in by ContextualQueryAugmenter.
    private static final PromptTemplate PROMPT = new PromptTemplate("""
            Answer the question using only the context below.
            Cite the passages you use by their numbers, like [1].
            If the context does not contain the answer, say that you don't know.

            Context:
            {context}

            Question: {query}""");

    private final EmbeddingModel embeddingModel;
    private final ChunkRetriever retriever;
    private final ChatClient chatClient;
    private final String chatModel;
    private final ContextualQueryAugmenter augmenter = ContextualQueryAugmenter.builder()
            .promptTemplate(PROMPT)
            .documentFormatter(QueryService::numberedContext)
            .build();

    public QueryService(EmbeddingModel embeddingModel, ChunkRetriever retriever, ChatClient.Builder chatClient,
                        @Value("${spring.ai.google.genai.chat.options.model}") String chatModel) {
        this.embeddingModel = embeddingModel;
        this.retriever = retriever;
        this.chatClient = chatClient.build();
        this.chatModel = chatModel;
    }

    public QueryResult ask(UUID runId, QueryRequest request) {
        return ask(runId, request, (stage, output) -> {});
    }

    // onStage receives each stage as it finishes (question, retrieve, prompt, answer),
    // with that stage's part of the QueryResult.
    public QueryResult ask(UUID runId, QueryRequest request, BiConsumer<String, Object> onStage) {
        // 1. Embed the question with the same model used for the chunks.
        float[] vector = callModel("embedding", () -> embeddingModel.embed(request.question()));
        float[] preview = Arrays.copyOf(vector, Math.min(VECTOR_PREVIEW, vector.length));
        onStage.accept("question", Map.of("question", request.question(), "dimensions", vector.length, "queryVectorPreview", preview));

        // 2. Retrieve the run's closest chunks.
        var query = Query.builder().text(request.question()).context(Map.of(
                ChunkRetriever.RUN_ID, runId,
                ChunkRetriever.TOP_K, request.topK(),
                ChunkRetriever.QUERY_VECTOR, vector)).build();
        List<Document> documents = retriever.retrieve(query);
        if (documents.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "This run has no embedded chunks. Ingest documents before asking a question.");
        }

        var matches = documents.stream().map(document -> new Match(
                (String) document.getMetadata().get("documentId"),
                (String) document.getMetadata().get("documentName"),
                (int) document.getMetadata().get("chunkId"),
                document.getText(),
                document.getScore())).toList();
        onStage.accept("retrieve", Map.of("matches", matches));

        // 3. Augment: put the numbered chunks and the question into one prompt.
        String prompt = augmenter.augment(query, documents).text();
        onStage.accept("prompt", Map.of("prompt", prompt));

        // 4. Generate the answer. Prompt(UserMessage) sends the text as-is, without template parsing.
        String answer = callModel("chat", () -> chatClient.prompt(new Prompt(new UserMessage(prompt))).call().content());
        onStage.accept("answer", Map.of("answer", answer, "model", chatModel));

        return new QueryResult(request.question(), vector.length, preview, matches, prompt, answer, chatModel);
    }

    // [1] (remote-work.md · chunk 02)
    // <chunk text>
    private static String numberedContext(List<Document> documents) {
        return IntStream.range(0, documents.size()).mapToObj(i -> {
            var document = documents.get(i);
            return "[%d] (%s · chunk %02d)%n%s".formatted(i + 1,
                    document.getMetadata().get("documentName"), document.getMetadata().get("chunkId"), document.getText());
        }).collect(Collectors.joining("\n\n"));
    }

    private static <T> T callModel(String kind, java.util.function.Supplier<T> call) {
        try {
            return call.get();
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "The " + kind + " model failed: " + exception.getMessage() + " Check that GEMINI_API_KEY is set.", exception);
        }
    }
}
