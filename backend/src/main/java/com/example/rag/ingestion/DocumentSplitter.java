package com.example.rag.ingestion;

import org.springframework.stereotype.Component;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;
import static com.example.rag.ingestion.IngestionModels.*;

@Component
public class DocumentSplitter {
    private static final Pattern WORD = Pattern.compile("\\S+", Pattern.UNICODE_CHARACTER_CLASS);

    public List<Chunk> split(String text, Settings settings) {
        var chunks = new ArrayList<Chunk>();
        if (settings.method().equals("words")) {
            var words = WORD.matcher(text).results().toList();
            for (int i = 0; i < words.size(); i += settings.size() - settings.overlap()) {
                int last = Math.min(i + settings.size(), words.size()) - 1;
                add(chunks, text, words.get(i).start(), words.get(last).end());
                if (last == words.size() - 1) break;
            }
        } else {
            var pattern = settings.method().equals("sentence")
                    ? Pattern.compile("[^.!?]+(?:[.!?]+|$)")
                    : Pattern.compile("\\S[\\s\\S]*?(?=\\r?\\n[\\t ]*\\r?\\n|$)");
            var matcher = pattern.matcher(text);
            while (matcher.find()) {
                int start = matcher.start();
                int end = matcher.end();
                while (start < end && Character.isWhitespace(text.charAt(start))) start++;
                while (end > start && Character.isWhitespace(text.charAt(end - 1))) end--;
                add(chunks, text, start, end);
            }
        }
        return List.copyOf(chunks);
    }

    private void add(List<Chunk> chunks, String source, int start, int end) {
        if (start == end) return;
        var text = source.substring(start, end);
        chunks.add(new Chunk(UUID.randomUUID(), chunks.size() + 1, start, end, text,
                (int) WORD.matcher(text).results().count()));
    }
}
