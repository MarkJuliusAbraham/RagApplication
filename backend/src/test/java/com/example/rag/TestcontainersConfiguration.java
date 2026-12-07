package com.example.rag;

import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.Embedding;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.ai.embedding.EmbeddingResponse;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.concurrent.atomic.AtomicInteger;

@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {
    @Bean
    @ServiceConnection
    PostgreSQLContainer postgresContainer() {
        return new PostgreSQLContainer(DockerImageName.parse("pgvector/pgvector:0.8.7-pg17")
                .asCompatibleSubstituteFor("postgres"));
    }

    // How many texts the fake embedding model has been asked for; the free tier counts each one.
    public static final AtomicInteger EMBEDDED_TEXTS = new AtomicInteger();

    // Stands in for Gemini so tests need no API key or network: the same text always
    // gets the same 768-dimension vector.
    @Bean
    @Primary
    EmbeddingModel fakeEmbeddingModel() {
        return new EmbeddingModel() {
            @Override
            public EmbeddingResponse call(EmbeddingRequest request) {
                EMBEDDED_TEXTS.addAndGet(request.getInstructions().size());
                var embeddings = new ArrayList<Embedding>();
                for (int i = 0; i < request.getInstructions().size(); i++) {
                    embeddings.add(new Embedding(fakeVector(request.getInstructions().get(i)), i));
                }
                return new EmbeddingResponse(embeddings);
            }

            @Override
            public float[] embed(Document document) {
                return fakeVector(document.getText());
            }
        };
    }

    // Stands in for the Gemini chat model: always answers the same way, citing passage [1].
    @Bean
    @Primary
    ChatModel fakeChatModel() {
        return prompt -> new ChatResponse(List.of(new Generation(new AssistantMessage(FAKE_ANSWER))));
    }

    public static final String FAKE_ANSWER = "Fake answer based on [1].";

    private static float[] fakeVector(String text) {
        var random = new Random(text.hashCode());
        var vector = new float[768];
        for (int i = 0; i < vector.length; i++) vector[i] = random.nextFloat() * 2 - 1;
        return vector;
    }
}
