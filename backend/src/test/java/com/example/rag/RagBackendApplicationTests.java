package com.example.rag;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import jakarta.persistence.EntityManager;
import org.springframework.context.annotation.Import;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
class RagBackendApplicationTests {

    @LocalServerPort
    private int port;

    @Autowired
    private EntityManager entityManager;

    @Test
    void connectsToPostgresWithPgvectorEnabled() {
        assertEquals(1L, ((Number) entityManager.createNativeQuery("SELECT count(*) FROM pg_extension WHERE extname = 'vector'").getSingleResult()).longValue());
        assertEquals(1L, ((Number) entityManager.createNativeQuery("SELECT count(*) FROM information_schema.schemata WHERE schema_name = 'rag'").getSingleResult()).longValue());
    }

    @Test
    void startsAndReportsHealthyWithPostgres() throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/actuator/health"))
                    .GET()
                    .build();
            var response = client.send(request, HttpResponse.BodyHandlers.ofString());

            assertEquals(200, response.statusCode());
            assertTrue(response.body().contains("\"status\":\"UP\""));
        }
    }
}
