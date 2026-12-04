package com.example.rag.ingestion;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;
import static com.example.rag.ingestion.IngestionModels.*;

@Service
public class IngestionService {
    private final IngestionRepository repository;
    private final DocumentSplitter splitter;

    public IngestionService(IngestionRepository repository, DocumentSplitter splitter) {
        this.repository = repository;
        this.splitter = splitter;
    }

    @Transactional
    public Run ingest(Request request) {
        if (request.settings().overlap() >= request.settings().size()) badRequest("Overlap must be smaller than chunk size.");
        var names = new HashSet<String>();
        var clientIds = new HashSet<String>();
        for (var source : request.documents()) {
            String name = source.name().toLowerCase(Locale.ROOT);
            if (!(name.endsWith(".md") || name.endsWith(".txt"))) badRequest("Only .md and .txt files are supported.");
            if (source.text().indexOf('\0') >= 0) badRequest("Documents must contain text, not binary data.");
            if (!clientIds.add(source.clientId()) || !names.add(hash(source.name(), source.text()))) badRequest("Duplicate documents in the batch.");
        }
        String fingerprint = hash(request.settings().toString(), request.documents().stream().map(source -> hash(source.clientId(), source.name(), source.text())).toList().toString());
        if (!repository.createRun(request, fingerprint)) {
            if (!repository.fingerprint(request.id()).equals(fingerprint)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Run ID already belongs to a different request.");
            }
            return get(request.id());
        }
        int total = 0;
        int position = 0;
        for (var source : request.documents()) {
            var chunks = splitter.split(source.text(), request.settings());
            total += chunks.size();
            if (total > 20_000) badRequest("The batch exceeds 20,000 chunks. Increase the chunk size.");
            var documentId = repository.saveSource(source, hash(source.name(), source.text()));
            repository.saveChunks(request.id(), documentId, source, position++, chunks);
        }
        return get(request.id());
    }

    @Transactional(readOnly = true)
    public Run get(UUID id) {
        return repository.findRun(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ingestion run not found."));
    }

    private void badRequest(String message) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message); }

    private String hash(String... values) {
        try {
            var digest = MessageDigest.getInstance("SHA-256");
            for (var value : values) {
                var bytes = value.getBytes(StandardCharsets.UTF_8);
                digest.update(Integer.toString(bytes.length).getBytes(StandardCharsets.UTF_8));
                digest.update((byte) ':');
                digest.update(bytes);
            }
            return HexFormat.of().formatHex(digest.digest());
        } catch (NoSuchAlgorithmException exception) { throw new IllegalStateException(exception); }
    }
}
