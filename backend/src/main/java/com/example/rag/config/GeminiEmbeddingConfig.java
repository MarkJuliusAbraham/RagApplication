package com.example.rag.config;

import com.google.genai.Client;
import com.google.genai.types.HttpOptions;
import com.google.genai.types.HttpRetryOptions;
import org.springframework.ai.google.genai.embedding.GoogleGenAiEmbeddingConnectionDetails;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import java.util.List;

// The Gemini SDK retries failed requests up to 5 times by default, including 429 "quota
// exceeded", and each retry sends every chunk in the batch again. Here a quota error fails at
// once with its message; only temporary server errors (5xx) are retried, at most twice.
// Spring AI uses this bean instead of building its own embedding client.
@Configuration
public class GeminiEmbeddingConfig {

    @Bean
    GoogleGenAiEmbeddingConnectionDetails googleGenAiEmbeddingConnectionDetails(
            @Value("${spring.ai.google.genai.embedding.api-key}") String apiKey) {
        var retries = HttpRetryOptions.builder().attempts(3).httpStatusCodes(List.of(500, 502, 503, 504)).build();
        var client = Client.builder().apiKey(apiKey).httpOptions(HttpOptions.builder().retryOptions(retries).build()).build();
        return GoogleGenAiEmbeddingConnectionDetails.builder().apiKey(apiKey).genAiClient(client).build();
    }
}
