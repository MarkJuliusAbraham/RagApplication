export const splittingMethods = [
  { id: 'paragraph', label: 'Paragraph', description: 'Each paragraph becomes one chunk. Blank lines define the boundaries.' },
  { id: 'sentence', label: 'Sentence', description: 'Each sentence becomes one chunk. This demonstration uses punctuation boundaries, not a language-aware sentence tokenizer.' },
  { id: 'words', label: 'Fixed word count', description: 'Chunks contain up to the configured number of whitespace-separated words. Overlap repeats words from the preceding chunk.' },
  { id: 'characters', label: 'Fixed characters (bad)', description: 'A deliberately bad strategy: cuts every N characters, ignoring words, sentences and paragraphs. Chunks break mid-word and split facts in two, so retrieval finds fragments instead of answers. Compare it with paragraph splitting.' },
]

// Chunk-size choices for the methods that use a size, and the size picked when switching to them.
export const sizeOptions = {
  words: { unit: 'words', label: 'Words per chunk', choices: [15, 30, 50, 80], initial: 30 },
  characters: { unit: 'characters', label: 'Characters per chunk', choices: [20, 40, 80, 160], initial: 40 },
}

export const defaultSplitting = { method: 'paragraph', size: 30, overlap: 5 }
