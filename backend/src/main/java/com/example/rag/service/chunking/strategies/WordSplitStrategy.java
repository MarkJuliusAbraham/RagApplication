package com.example.rag.service.chunking.strategies;

import com.example.rag.model.Chunk;
import com.example.rag.model.SplitSettings;
import org.springframework.stereotype.Component;
import java.util.List;

// Fixed-size windows of settings.size() words, each overlapping the previous
// one by settings.overlap() words.
@Component
public class WordSplitStrategy implements SplitStrategy {
    @Override
    public String method() {
        return "words";
    }

    @Override
    public List<Chunk> split(String text, SplitSettings settings) {
        var chunks = new ChunkCollector(text);
        var words = ChunkCollector.WORD.matcher(text).results().toList();
        for (int i = 0; i < words.size(); i += settings.size() - settings.overlap()) {
            int last = Math.min(i + settings.size(), words.size()) - 1;
            chunks.add(words.get(i).start(), words.get(last).end());
            if (last == words.size() - 1) break;
        }
        return chunks.toList();
    }
}
