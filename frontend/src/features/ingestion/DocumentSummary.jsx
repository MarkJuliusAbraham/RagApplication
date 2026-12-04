import Icon from '../../components/Icon'

export default function DocumentSummary({ documents, ingestionStatus, processedCount, onInspect }) {
  const bytes = documents.reduce((sum, document) => sum + new TextEncoder().encode(document.text).length, 0)
  const chunks = documents.reduce((sum, document) => sum + document.chunks.length, 0)
  return <section className="global-documents" aria-label="Shared source documents">
    <div className="documents-summary"><Icon name="files" size={18} /><strong>Documents</strong><span>{documents.length} documents · {(bytes / 1024).toFixed(1)} KB{ingestionStatus !== 'idle' && <> · {chunks} chunks</>}</span><span className="processed-count" aria-live="polite">{processedCount} / {documents.length} chunked</span>{ingestionStatus === 'running' && <span className="summary-running">Ingesting…</span>}<button className="documents-toggle" onClick={onInspect}>Inspect documents<Icon name="chevron" size={14} /></button></div>
  </section>
}
