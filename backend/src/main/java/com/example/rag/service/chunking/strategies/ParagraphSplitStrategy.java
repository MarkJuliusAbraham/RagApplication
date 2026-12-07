package com.example.rag.service.chunking.strategies;

import org.springframework.stereotype.Component;
import java.util.regex.Pattern;

// Splits on blank lines: each paragraph becomes one chunk.
@Component
public class ParagraphSplitStrategy extends PatternSplitStrategy {
    public ParagraphSplitStrategy() {
        super(Pattern.compile("\\S[\\s\\S]*?(?=\\r?\\n[\\t ]*\\r?\\n|$)"));
    }

    @Override
    public String method() {
        return "paragraph";
    }
}
