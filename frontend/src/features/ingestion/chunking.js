export const splittingMethods = [
  { id: 'paragraph', label: 'Paragraph', description: 'Each paragraph becomes one chunk. Blank lines define the boundaries.' },
  { id: 'sentence', label: 'Sentence', description: 'Each sentence becomes one chunk. This demonstration uses punctuation boundaries, not a language-aware sentence tokenizer.' },
  { id: 'words', label: 'Fixed word count', description: 'Chunks contain up to the configured number of whitespace-separated words. Overlap repeats words from the preceding chunk.' },
]

export const defaultSplitting = { method: 'paragraph', size: 30, overlap: 5 }

function trimRange(text, start, end) {
  while (start < end && /\s/.test(text[start])) start++
  while (end > start && /\s/.test(text[end - 1])) end--
  return { start, end }
}

export function splitDocument(text, { method, size, overlap }) {
  let ranges
  if (method === 'words') {
    const words = [...text.matchAll(/\S+/g)]
    const limit = Math.max(1, Math.floor(Number(size) || 1))
    const repeated = Math.max(0, Math.min(limit - 1, Math.floor(Number(overlap) || 0)))
    ranges = []
    for (let i = 0; i < words.length; i += limit - repeated) {
      const last = words[Math.min(i + limit, words.length) - 1]
      ranges.push({ start: words[i].index, end: last.index + last[0].length })
      if (i + limit >= words.length) break
    }
  } else {
    const pattern = method === 'sentence' ? /[^.!?]+(?:[.!?]+|$)/g : /[^\n]+/g
    ranges = [...text.matchAll(pattern)].map(match => trimRange(text, match.index, match.index + match[0].length))
  }
  return ranges.filter(({ start, end }) => end > start).map(({ start, end }, i) => ({
    id: i + 1,
    start,
    end,
    text: text.slice(start, end),
    words: text.slice(start, end).match(/\S+/g)?.length || 0,
  }))
}

export function buildCorpus(documents, splitting) {
  return documents.map(document => ({ ...document, chunks: splitDocument(document.text, splitting) }))
}

// Preserve the query demonstration's paragraph-based relevance fixtures while
// mapping their source ranges to the currently configured chunk boundaries.
export function resolveExample(example, corpus) {
  const candidates = new Map()
  for (const match of example.matches) {
    const document = corpus.find(doc => doc.id === match.doc)
    const paragraph = document.paragraphs[match.chunk]
    const start = document.text.indexOf(paragraph)
    const end = start + paragraph.length
    document.chunks.forEach((chunk, index) => {
      const intersection = Math.max(0, Math.min(end, chunk.end) - Math.max(start, chunk.start))
      if (!intersection) return
      const score = Number((match.score * (.7 + .3 * intersection / paragraph.length)).toFixed(2))
      const key = `${document.id}-${index}`
      if (!candidates.has(key) || candidates.get(key).score < score) candidates.set(key, { doc: document.id, chunk: index, score })
    })
  }
  const matches = [...candidates.values()].sort((a, b) => b.score - a.score).slice(0, 3)
  const source = corpus.find(doc => doc.id === matches[0].doc)
  return { ...example, matches, citation: `${source.name} · chunk ${String(matches[0].chunk + 1).padStart(2, '0')}` }
}

export function describeStage(stage, corpus, splitting) {
  const total = corpus.reduce((sum, doc) => sum + doc.chunks.length, 0)
  if (stage.id === 'documents') return { ...stage, input: `${corpus.length} source documents`, body: 'Source files are staged in the browser. Starting ingestion stores the original text and captures the selected splitting settings in PostgreSQL.' }
  if (stage.id === 'chunks') return { ...stage,
    detail: splittingMethods.find(method => method.id === splitting.method).label + ' splitting',
    body: splittingMethods.find(method => method.id === splitting.method).description + ' Each resulting chunk is embedded independently.',
    output: `${total} chunks`,
    fact: 'Each resulting chunk receives one embedding. Different boundaries change the context available during retrieval.',
  }
  if (stage.id === 'embeddings') return { ...stage, input: `${total} text chunks`, output: `${total} embedding vectors` }
  return stage
}
