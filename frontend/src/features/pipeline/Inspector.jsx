import { useEffect, useRef } from 'react'
import Icon from '../../components/Icon'
import { stages } from '../../data/demo'
import ChunkExplorer from '../chunking/ChunkExplorer'
import DocumentCollection from '../documents/DocumentCollection'
import useReveal, { revealClass } from './useReveal'
import { describeStage } from './stages'

// An embedding is just a list of numbers; show how many and the first few.
function VectorPreview({ values, dimensions }) {
  return <code className="vector-code">{dimensions} numbers: [{values.slice(0, 6).map(v => v.toFixed(3)).join(', ')}, …]</code>
}
function Matches({ matches, onSource }) {
  return <div className="matches">{matches.map((match, i) =>
    <button className="match" key={`${match.documentId}-${match.chunkId}`} onClick={() => onSource(match.documentId)}><div><span className="match-rank">{i + 1}</span><strong>{match.documentName} · chunk {String(match.chunkId).padStart(2, '0')}</strong><span className="match-score">{match.score.toFixed(2)}</span></div><p>{match.text}</p><span className="match-track"><i style={{ width: `${Math.max(0, match.score) * 100}%` }} /></span></button>
  )}<p className="sample-note">Score = cosine similarity between the question vector and each chunk vector (1 − pgvector's &lt;=&gt; distance).</p></div>
}
function NoQuery({ icon, running }) {
  return running
    ? <div className="no-ingestion-results"><Icon name={icon} size={24} /><h3>Working on it…</h3><p>This stage is running. Its results appear here as soon as it finishes.</p></div>
    : <div className="no-ingestion-results"><Icon name={icon} size={24} /><h3>No question yet</h3><p>Ask a question above to run the query pipeline against the ingested documents.</p></div>
}
function Working({ icon, text }) {
  return <div className="no-ingestion-results"><Icon name={icon} size={24} /><h3>Working on it…</h3><p>{text}</p></div>
}
export default function Inspector({ selected, document, documents, splitting, ingestion, onDocumentSelect, onDocumentsAdd, query, queryRunning, onSource }) {
  const stage = describeStage(stages.find(s => s.id === selected), documents, splitting)
  const running = ingestion.status === 'running'
  // While ingestion runs, a stage has no results until the backend reports it finished.
  const pending = id => running && !ingestion.completedStages.includes(id)
  // Results fill in while the run is going, and just after it finishes (the Store stage).
  const populating = running || ingestion.revealingStore
  const storedRows = documents.reduce((sum, doc) => sum + doc.chunks.length, 0)
  // Each list is replayed item by item once its stage's results arrive.
  const revealVectors = populating && selected === 'embeddings' && !pending('embeddings')
  const vectorsDone = useReveal(document?.chunks.length ?? 0, revealVectors)
  const revealRows = populating && selected === 'store' && !pending('store')
  const rowsDone = useReveal(storedRows, revealRows)
  const content = useRef(null)
  // While rows are being saved, scroll the panel so the newest saved row stays in view,
  // with a couple of waiting rows below it. Only the panel scrolls, never the page.
  useEffect(() => {
    const box = content.current
    const row = box?.querySelectorAll('tbody tr')[rowsDone - 1]
    if (!revealRows || !row) return
    const overflow = row.getBoundingClientRect().bottom + row.offsetHeight * 2 - box.getBoundingClientRect().bottom
    if (overflow > 0) box.scrollTop += overflow
  }, [rowsDone, revealRows])
  return <div className="inspection-grid">
    <aside className="explanation"><div className="explanation-title"><Icon name="book" size={17} /><span>Stage details</span><span>{String(stages.filter(s => s.lane === stage.lane).findIndex(s => s.id === stage.id) + 1).padStart(2, '0')} / 04</span></div><h3>{stage.explanation}</h3><p>{stage.body}</p><div className="io-row"><span>IN</span><strong>{stage.input}</strong></div><div className="io-row"><span>OUT</span><strong>{stage.output}</strong></div><div className="lesson-note"><Icon name="info" size={17} /><p>{stage.fact}</p></div></aside>
    <section className="inspector"><div className="panel-heading"><div className="panel-title"><span className={`small-icon ${stage.role}`}><Icon name={stage.icon} size={17} /></span><h2>{stage.title}</h2></div>
      {['chunks', 'embeddings'].includes(selected) && document && <label className="panel-document">Document<select value={document.id} onChange={event => onDocumentSelect(event.target.value)}>{documents.map(doc => <option value={doc.id} key={doc.id}>{doc.name}</option>)}</select></label>}</div>
      <div className="inspector-content" ref={content}>
        <>
        {selected === 'documents' && <DocumentCollection onAdd={onDocumentsAdd} ingestion={ingestion} documents={documents} selectedId={document?.id} onSelect={onDocumentSelect} />}
        {selected === 'chunks' && (pending('chunks')
          ? <Working icon="chunks" text="Splitting each document into chunks." />
          : document
          ? <ChunkExplorer document={document} splitting={splitting} populating={populating} />
          : <div className="no-ingestion-results"><Icon name="chunks" size={24} /><h3>No documents yet</h3><p>Add documents in the Documents stage to see how they are split.</p></div>)}
        {selected === 'embeddings' && (pending('embeddings')
          ? <Working icon="vector" text="Each chunk is being embedded with gemini-embedding-2." />
          : document?.chunks.some(chunk => chunk.embeddingPreview)
          ? <><div className="content-meta"><span><Icon name="vector" size={14} />{document.name}</span><span>{revealVectors && vectorsDone < document.chunks.length ? `${vectorsDone} of ${document.chunks.length}` : document.chunks.length} vectors · {document.chunks[0].dimensions} dimensions each</span></div>
              {document.chunks.filter(chunk => chunk.embeddingPreview).map((chunk, i) => <div className={`chunk-embedding ${revealClass(i, vectorsDone, revealVectors)}`} key={chunk.id}><p><strong>Chunk {String(chunk.id).padStart(2, '0')}</strong> {chunk.text}</p>{revealVectors && i >= vectorsDone ? <code className="vector-code">embedding…</code> : <VectorPreview values={chunk.embeddingPreview} dimensions={chunk.dimensions} />}</div>)}</>
          : <div className="no-ingestion-results"><Icon name="vector" size={24} /><h3>No embeddings yet</h3><p>Start ingestion to split this document and embed each chunk with gemini-embedding-2.</p></div>)}
        {selected === 'store' && (pending('store') ? <Working icon="database" text="Saving the chunks and their vectors to PostgreSQL." /> : <><div className="content-meta"><span><Icon name="database" size={14} />rag.document_chunks</span><span>{revealRows && rowsDone < storedRows ? `${rowsDone} of ${storedRows}` : storedRows} stored chunks</span></div><div className="table-scroll"><table><thead><tr><th>source</th><th>chunk</th><th>embedding</th></tr></thead><tbody>{documents.flatMap(doc => doc.chunks.map((chunk, i) => ({ doc, chunk, i }))).map(({ doc, chunk, i }, row) => <tr key={`${doc.id}-${i}`} className={revealClass(row, rowsDone, revealRows)}><td>{doc.name}</td><td>{String(i + 1).padStart(2, '0')}</td><td className="vector-cell">{revealRows && row >= rowsDone ? 'saving…' : chunk.dimensions ? `vector(${chunk.dimensions})` : 'Not generated'}</td></tr>)}</tbody></table></div></>)}
        {selected === 'question' && (query?.queryVectorPreview ? <><div className="content-meta"><span>Question → query vector</span><span>{query.dimensions} dimensions · same model as the chunks</span></div><blockquote>{query.question}</blockquote><VectorPreview values={query.queryVectorPreview} dimensions={query.dimensions} /></> : <NoQuery icon="question" running={queryRunning} />)}
        {selected === 'retrieve' && (query?.matches ? <><div className="content-meta"><span>Retrieved chunks</span><span>Top {query.matches.length} by similarity</span></div><Matches matches={query.matches} onSource={onSource} /></> : <NoQuery icon="search" running={queryRunning} />)}
        {selected === 'prompt' && (query?.prompt ? <><div className="content-meta"><span>Built by ContextualQueryAugmenter</span><span>Sent as one user message</span></div><pre className="data-preview">{query.prompt}</pre></> : <NoQuery icon="prompt" running={queryRunning} />)}
        {selected === 'answer' && (query?.answer ? <div className="answer-preview">
          <section className="answer-block"><span className="answer-label"><Icon name="sparkles" size={16} />Model answer · generated by {query.model}</span><h3>{query.question}</h3><p className="model-answer">{query.answer}</p></section>
          <section className="context-block"><span className="prompt-label">CONTEXT GIVEN TO THE MODEL · {query.matches.length} retrieved chunks relevant to the question</span><p className="sample-note">These chunks were retrieved from pgvector, not written by the model. The model saw only these passages, and [n] in its answer refers to them.</p>
            {query.matches.map((match, i) => <button className="citation" key={i} onClick={() => onSource(match.documentId)}><span className="match-rank">{i + 1}</span><span><strong>{match.documentName} · chunk {String(match.chunkId).padStart(2, '0')}</strong> · similarity {match.score.toFixed(2)}<br />{match.text}</span><Icon name="arrow" size={14} /></button>)}</section>
        </div> : <NoQuery icon="sparkles" running={queryRunning} />)}
        </>
      </div>
    </section>

  </div>
}
