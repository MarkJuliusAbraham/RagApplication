package com.example.rag.service.chunking.strategies;

import org.springframework.stereotype.Component;
import java.util.regex.Pattern;

// Splits after runs of . ! or ?: each sentence becomes one chunk.
@Component
public class SentenceSplitStrategy extends PatternSplitStrategy {
    public SentenceSplitStrategy() {
        super(Pattern.compile("[^.!?]+(?:[.!?]+|$)"));
    }

    @Override
    public String method() {
        return "sentence";
    }
}
