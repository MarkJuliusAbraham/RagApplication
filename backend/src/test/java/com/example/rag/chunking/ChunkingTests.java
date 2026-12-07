package com.example.rag.chunking;

import com.example.rag.model.Chunk;
import com.example.rag.model.SplitSettings;
import com.example.rag.service.chunking.DocumentSplitter;
import com.example.rag.service.chunking.SplitStrategyResolver;
import com.example.rag.service.chunking.strategies.CharacterSplitStrategy;
import com.example.rag.service.chunking.strategies.ParagraphSplitStrategy;
import com.example.rag.service.chunking.strategies.SentenceSplitStrategy;
import com.example.rag.service.chunking.strategies.WordSplitStrategy;
import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class ChunkingTests {
    private final DocumentSplitter splitter = new DocumentSplitter(new SplitStrategyResolver(List.of(
            new ParagraphSplitStrategy(), new SentenceSplitStrategy(), new WordSplitStrategy(), new CharacterSplitStrategy())));

    @Test
    void fixedWordChunksOverlapAndRetainUtf16Offsets() {
        var text = "one 😀 two three four five six seven";
        var chunks = splitter.split(text, new SplitSettings("words", 4, 2));
        assertEquals(List.of("one 😀 two three", "two three four five", "four five six seven"), chunks.stream().map(Chunk::text).toList());
        for (var chunk : chunks) assertEquals(chunk.text(), text.substring(chunk.start(), chunk.end()));
    }

    @Test
    void fixedCharacterChunksIgnoreWordBoundaries() {
        var text = "Laptops arrive in three days.";
        var chunks = splitter.split(text, new SplitSettings("characters", 10, 0));
        assertEquals(List.of("Laptops ar", "rive in th", "ree days."), chunks.stream().map(Chunk::text).toList());
        for (var chunk : chunks) assertEquals(chunk.text(), text.substring(chunk.start(), chunk.end()));
    }
}
