package com.example.rag.service.chunking;

import com.example.rag.service.chunking.strategies.SplitStrategy;
import org.springframework.stereotype.Component;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

// Decides which SplitStrategy to use for a given Settings.method() value.
// Spring passes in every SplitStrategy bean, so adding a split method only
// means writing a new SplitStrategy class; nothing here changes.
@Component
public class SplitStrategyResolver {
    // Each strategy, keyed by the method name it handles, e.g. "words" -> WordSplitStrategy.
    private final Map<String, SplitStrategy> strategiesByMethod = new HashMap<>();

    public SplitStrategyResolver(List<SplitStrategy> strategies) {
        for (SplitStrategy strategy : strategies) {
            strategiesByMethod.put(strategy.method(), strategy);
        }
    }

    public SplitStrategy resolve(String method) {
        SplitStrategy strategy = strategiesByMethod.get(method);
        if (strategy == null) {
            throw new IllegalArgumentException("Unknown split method: " + method);
        }
        return strategy;
    }
}
