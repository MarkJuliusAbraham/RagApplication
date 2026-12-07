package com.example.rag.service.chunking.strategies;

import com.example.rag.model.Chunk;
import com.example.rag.model.SplitSettings;
import org.springframework.stereotype.Component;
import java.util.List;

// Deliberately bad chunking, for comparison: cuts every settings.size() characters
// and ignores words, sentences and paragraphs. Chunks start and end mid-word and
// split facts in two, so retrieval finds fragments instead of whole answers.
@Component
public class CharacterSplitStrategy implements SplitStrategy {
    @Override
    public String method() {
        return "characters";
    }

    @Override
    public List<Chunk> split(String text, SplitSettings settings) {
        var chunks = new ChunkCollector(text);
        int start = 0;
        while (start < text.length()) {
            int end = Math.min(start + settings.size(), text.length());
            // Never cut an emoji (a UTF-16 surrogate pair) in half.
            if (end < text.length() && Character.isLowSurrogate(text.charAt(end))) end++;
            chunks.addTrimmed(start, end);
            start = end;
        }
        return chunks.toList();
    }
}
