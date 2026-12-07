package com.example.rag.service.chunking.strategies;

import com.example.rag.model.Chunk;
import com.example.rag.model.SplitSettings;
import java.util.List;
import java.util.regex.Pattern;

// Base for strategies where each regex match becomes one trimmed chunk.
abstract class PatternSplitStrategy implements SplitStrategy {
    private final Pattern pattern;

    PatternSplitStrategy(Pattern pattern) {
        this.pattern = pattern;
    }

    @Override
    public List<Chunk> split(String text, SplitSettings settings) {
        var chunks = new ChunkCollector(text);
        var matcher = pattern.matcher(text);
        while (matcher.find()) {
            chunks.addTrimmed(matcher.start(), matcher.end());
        }
        return chunks.toList();
    }
}
