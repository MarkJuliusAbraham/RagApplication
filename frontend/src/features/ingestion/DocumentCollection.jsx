import Icon from '../../components/Icon'
import IngestionStatus from './IngestionStatus'
import DocumentUpload from './DocumentUpload'

export default function DocumentCollection({ documents, selectedId, onSelect, ingestion, onAdd }) {
  const selected = documents.find(document => document.id === selectedId)
  return <div className="document-controls">
    <div className="collection-heading"><div><h3>Source documents</h3><p>Loaded source files · persisted when ingestion starts</p></div><DocumentUpload documents={documents} onAdd={onAdd} disabled={ingestion.status === 'running'} /></div>
    <div className="ingestion-actions"><div aria-live="polite"><strong>{documents.filter(doc => ingestion.documentStatus(doc) === 'complete').length} of {documents.length} documents chunked</strong><p>{ingestion.status === 'running' ? 'Storing documents and splitting · batch in progress' : ingestion.status === 'complete' ? 'Chunking complete · saved in PostgreSQL. Embeddings are not generated yet.' : 'Start a batch from the Ingestion configuration panel.'}</p></div></div>
    <div className={`source-files ${ingestion.animateCompletion ? 'ingestion-completed' : ''}`}>{documents.map((document, index) => <button style={{ '--completion-delay': `${index * 240}ms` }} key={document.id} aria-pressed={selectedId === document.id} className={selectedId === document.id ? 'active' : ''} onClick={() => onSelect(document.id)}><Icon name="files" size={21} /><span><strong>{document.name}</strong><small>{new TextEncoder().encode(document.text).length} bytes{ingestion.settings && <> · {document.chunks.length} chunks</>}</small></span><span className="document-completion-status">{ingestion.animateCompletion && <span className="previous-document-status" aria-hidden="true">Not chunked</span>}<IngestionStatus status={ingestion.documentStatus(document)} showDot={ingestion.documentStatus(document) !== 'complete'} />{ingestion.documentStatus(document) === 'complete' && <span className="completion-check" aria-hidden="true"><Icon name="check" size={12} /></span>}</span></button>)}</div>
    <article className="shared-source-preview"><div><strong>{selected.name}</strong><span>Source text</span></div><h3>{selected.section}</h3>{selected.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</article>
  </div>
}


