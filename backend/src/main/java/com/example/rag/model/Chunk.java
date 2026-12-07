package com.example.rag.model;

// One split passage. id is its position (1, 2, 3...).
// start/end locate the text in the source: start included, end excluded.
// Offsets use UTF-16, matching JavaScript string indexes.
public record Chunk(int id, int start, int end, String text, int words) {}
