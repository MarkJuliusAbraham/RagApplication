const labels = { idle: 'Not processed', running: 'In progress', complete: 'Chunked' }

export default function IngestionStatus({ status, showDot = true }) {
  return <span className={`ingestion-status ${status}`}>{showDot && <i aria-hidden="true" />}{labels[status]}</span>
}
