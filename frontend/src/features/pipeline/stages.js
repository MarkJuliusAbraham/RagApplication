import { splittingMethods } from '../chunking/chunking'

export function describeStage(stage, corpus, splitting) {
  const total = corpus.reduce((sum, doc) => sum + doc.chunks.length, 0)
  if (stage.id === 'documents') return { ...stage, input: `${corpus.length} source documents`, body: 'Source files are staged in the browser. Starting ingestion stores the original text and captures the selected splitting settings in PostgreSQL.' }
  if (stage.id === 'chunks') return { ...stage,
    detail: splittingMethods.find(method => method.id === splitting.method).label + ' splitting',
    body: splittingMethods.find(method => method.id === splitting.method).description + ' Each resulting chunk is embedded independently.',
    output: `${total} chunks`,
    fact: 'Each resulting chunk receives one embedding. Different boundaries change the context available during retrieval.',
  }
  if (stage.id === 'embeddings') return { ...stage, detail: 'gemini-embedding-2', input: `${total} text chunks`, output: `${total} embedding vectors` }
  if (stage.id === 'question') return { ...stage, detail: 'gemini-embedding-2' }
  if (stage.id === 'retrieve') return { ...stage, detail: 'pgvector cosine search' }
  if (stage.id === 'answer') return { ...stage, detail: 'Gemini via ChatClient' }
  return stage
}
