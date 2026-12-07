package com.example.rag.model;

import jakarta.validation.constraints.*;

// How to split a document, as chosen in the frontend.
// Size is a word count for "words" and a character count for "characters";
// overlap (words) is used only by "words".
public record SplitSettings(
        @NotNull @Pattern(regexp = "paragraph|sentence|words|characters") String method,
        @Min(1) @Max(2000) int size,
        @Min(0) @Max(1999) int overlap) {}
