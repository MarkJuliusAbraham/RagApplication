import { useState } from 'react'
import Icon from './Icon'
import { documents as sampleSources, stages, vectorValues } from '../data/demo'
import ChunkExplorer from '../features/ingestion/ChunkExplorer'
import DocumentCollection from '../features/ingestion/DocumentCollection'
import { buildCorpus, defaultSplitting, describeStage } from '../features/ingestion/chunking'

const demoDocuments = buildCorpus(sampleSources, defaultSplitting)

function VectorPreview({ seed = 0 }) {
  const values = vectorValues(seed)
  return <><div className="vector-grid" aria-label="48 illustrative embedding dimensions">{values.map((value, i) => <span key={i} style={{ background: value > 0 ? `rgba(63,112,167,${.15 + Math.abs(value) * .7})` : `rgba(193,131,60,${.15 + Math.abs(value) * .7})` }} title={`Dimension ${i + 1}: ${value.toFixed(4)}`} />)}</div><div className="vector-scale"><span>−1.0</span><span>48 illustrative dimensions</span><span>+1.0</span></div><code className="vector-code">[{values.slice(0, 7).map(v => v.toFixed(3)).join(', ')}, …]</code></>
}
function Matches({ documents, example, topK, onSource }) {
  return <div className="matches">{example.matches.slice(0, topK).map((match, i) => {
    const doc = documents.find(d => d.id === match.doc) || demoDocuments.find(d => d.id === match.doc)
    return <button className="match" key={`${match.doc}-${match.chunk}`} onClick={() => onSource(doc.id)}><div><span className="match-rank">{i + 1}</span><strong>{doc.name}</strong><span className="match-score">{match.score.toFixed(2)}</span></div><p>{(typeof doc.chunks[match.chunk] === 'string' ? doc.chunks[match.chunk] : doc.chunks[match.chunk].text)}</p><span className="match-track"><i style={{ width: `${match.score * 100}%` }} /></span></button>
  })}<p className="sample-note">Illustrative rankings mapped to current chunks · no vector search is executed</p></div>
}
export default function Inspector({ selected, document, documents, splitting, ingestion, onDocumentSelect, onDocumentsAdd, example, topK, onTopK, onSource }) {
  const queryDocuments = demoDocuments
  const stage = describeStage(stages.find(s => s.id === selected), documents, splitting)
  const [tab, setTab] = useState('preview')
  return <div className="inspection-grid">
    <aside className="explanation"><div className="explanation-title"><Icon name="book" size={17} /><span>Stage details</span><span>{String(stages.filter(s => s.lane === stage.lane).findIndex(s => s.id === stage.id) + 1).padStart(2, '0')} / 04</span></div><h3>{stage.explanation}</h3><p>{stage.body}</p><div className="io-row"><span>IN</span><strong>{stage.input}</strong></div><div className="io-row"><span>OUT</span><strong>{stage.output}</strong></div><div className="lesson-note"><Icon name="info" size={17} /><p>{stage.fact}</p></div></aside>
    <section className="inspector"><div className="panel-heading"><div className="panel-title"><span className={`small-icon ${stage.role}`}><Icon name={stage.icon} size={17} /></span><h2>{stage.title}</h2></div><div className="segmented" aria-label="Inspector view"><button className={tab === 'preview' ? 'active' : ''} onClick={() => setTab('preview')}>Preview</button><button className={!document.chunks.length && ['chunks', 'embeddings', 'store'].includes(selected) ? <div className="no-ingestion-results"><Icon name={stage.icon} size={24} /><h3>No ingestion results</h3><p>Start ingestion to store this document and produce its chunks.</p></div> : tab === 'data' ? 'active' : ''} onClick={() => setTab('data')}><Icon name="code" size={13} />Data</button></div></div>
      <div className="inspector-content">
        {tab === 'data' ? <pre className="data-preview">{JSON.stringify({ stage: stage.id, simulated: stage.lane === 'query' || selected === 'embeddings', source: document.name, input: stage.input, output: stage.output, ...(selected === 'embeddings' ? { vector_preview: vectorValues(documents.indexOf(document)).slice(0, 8) } : selected === 'retrieve' ? { top_k: topK, matches: example.matches.slice(0, topK) } : selected === 'answer' ? { answer: example.answer, source: example.citation } : { text: document.text, splitting, chunks: document.chunks }) }, null, 2)}</pre> : <>
        {selected === 'documents' && <DocumentCollection onAdd={onDocumentsAdd} ingestion={ingestion} documents={documents} selectedId={document.id} onSelect={onDocumentSelect} />}
        {selected === 'chunks' && <ChunkExplorer document={document} splitting={splitting} />}
        {selected === 'embeddings' && <div className="no-ingestion-results"><Icon name="vector" size={24} /><h3>Embeddings not generated</h3><p>Documents and chunks are persisted. A real embedding model will be connected in the next implementation step.</p></div>}
        {selected === 'store' && <><div className="content-meta"><span><Icon name="database" size={14} />rag.document_chunks</span><span>{documents.reduce((sum, doc) => sum + doc.chunks.length, 0)} stored chunks</span></div><div className="table-scroll"><table><thead><tr><th>id</th><th>source</th><th>chunk</th><th>embedding</th></tr></thead><tbody>{documents.flatMap(doc => doc.chunks.map((chunk, i) => <tr key={`${doc.id}-${i}`}><td>{`${doc.id}-${chunk.id}`}</td><td>{doc.name}</td><td>{String(i + 1).padStart(2, '0')}</td><td className="vector-cell">Not generated</td></tr>))}</tbody></table></div></>}
        {selected === 'question' && <><div className="content-meta"><span>Question → query vector</span><span>Same embedding model</span></div><blockquote>{example.question}</blockquote><VectorPreview seed={5} /></>}
        {selected === 'retrieve' && <><div className="content-meta"><span>Retrieved chunks</span><label className="top-k">Top K <select value={topK} onChange={e => onTopK(Number(e.target.value))}>{[1, 2, 3].map(n => <option key={n}>{n}</option>)}</select></label></div><Matches documents={queryDocuments} example={example} topK={topK} onSource={onSource} /></>}
        {selected === 'prompt' && <div className="prompt-preview"><div><span className="prompt-label">INSTRUCTIONS</span><p>Answer using only the provided context. Cite your sources. If the context is insufficient, say so.</p></div><div><span className="prompt-label">RETRIEVED CONTEXT</span>{example.matches.slice(0, topK).map((m, i) => <p key={i}>[{i + 1}] {queryDocuments.find(d => d.id === m.doc).chunks[m.chunk].text}</p>)}</div><div><span className="prompt-label">QUESTION</span><p>{example.question}</p></div></div>}
        {selected === 'answer' && <div className="answer-preview"><span className="answer-label"><Icon name="sparkles" size={16} />Example response</span><h3>{example.question}</h3><p>{example.answer} <sup>[1]</sup></p><button className="citation" onClick={() => onSource(example.doc)}><Icon name="files" size={14} />{example.citation}<Icon name="arrow" size={14} /></button><p className="sample-note">Scripted answer · no LLM request was made</p></div>}
        </>}
      </div>
    </section>

  </div>
}
