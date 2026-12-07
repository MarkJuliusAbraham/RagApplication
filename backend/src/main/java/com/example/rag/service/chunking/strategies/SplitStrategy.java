package com.example.rag.service.chunking.strategies;

import com.example.rag.model.Chunk;
import com.example.rag.model.SplitSettings;
import java.util.List;

// One way of splitting a document into chunks. Each implementation handles one
// value of SplitSettings.method(); DocumentSplitter picks the matching one.
public interface SplitStrategy {
    // The SplitSettings.method() value this strategy handles, e.g. "words".
    String method();

    List<Chunk> split(String text, SplitSettings settings);
}
