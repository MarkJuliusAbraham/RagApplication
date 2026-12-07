package com.example.rag.service.chunking.strategies;

import com.example.rag.model.Chunk;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

// Builds the numbered chunk list for one document, shared by every strategy.
final class ChunkCollector {
    static final Pattern WORD = Pattern.compile("\\S+", Pattern.UNICODE_CHARACTER_CLASS);

    private final String source;
    private final List<Chunk> chunks = new ArrayList<>();

    ChunkCollector(String source) {
        this.source = source;
    }

    // Adds source[start, end) as the next chunk; empty ranges are skipped.
    void add(int start, int end) {
        if (start == end) return;
        var text = source.substring(start, end);
        chunks.add(new Chunk(chunks.size() + 1, start, end, text,
                (int) WORD.matcher(text).results().count()));
    }

    // Same as add, after trimming whitespace from both ends of the range.
    void addTrimmed(int start, int end) {
        while (start < end && Character.isWhitespace(source.charAt(start))) start++;
        while (end > start && Character.isWhitespace(source.charAt(end - 1))) end--;
        add(start, end);
    }

    List<Chunk> toList() {
        return List.copyOf(chunks);
    }
}
