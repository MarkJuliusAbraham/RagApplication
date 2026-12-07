package com.example.rag.service.chunking;

import com.example.rag.model.Chunk;
import com.example.rag.model.SplitSettings;
import org.springframework.stereotype.Component;
import java.util.List;

// Asks the resolver which strategy matches SplitSettings.method(), then hands the work to it.
@Component
public class DocumentSplitter {
    private final SplitStrategyResolver resolver;

    public DocumentSplitter(SplitStrategyResolver resolver) {
        this.resolver = resolver;
    }

    public List<Chunk> split(String text, SplitSettings settings) {
        var strategy = resolver.resolve(settings.method());
        return strategy.split(text, settings);
    }
}
