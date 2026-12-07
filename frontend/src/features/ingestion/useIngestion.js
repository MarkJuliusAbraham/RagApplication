import { useEffect, useRef, useState } from 'react'
import streamPipeline from '../pipeline/streamPipeline'

const savedRunKey = 'rag.lastIngestionRun'
const stageOrder = ['documents', 'chunks', 'embeddings', 'store']
// How long the Store stage stays on screen after a run, so its rows can finish appearing.
const storeRevealMs = 2500

async function readResponse(response) {
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.detail || error.message || `Backend returned ${response.status}. Restart the updated Java backend and retry.`)
  }
  return response.json()
}

export default function useIngestion() {
  const [result, setResult] = useState(null)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [requestSettings, setRequestSettings] = useState(null)
  const [activeDocumentIds, setActiveDocumentIds] = useState([])
  // After a run succeeds: 'store' while the saved rows are revealed, then 'documents' while
  // the documents are marked as chunked. null otherwise.
  const [finishing, setFinishing] = useState(null)
  const [stageId, setStageId] = useState('documents')
  const [completed, setCompleted] = useState([])
  // The run as each finished stage left it (chunks first, then vectors); shown while running.
  const [draft, setDraft] = useState(null)
  const started = useRef(false)
  const busy = useRef(false)

  useEffect(() => {
    const id = localStorage.getItem(savedRunKey)
    if (!id) return
    const controller = new AbortController()
    fetch(`/api/ingestion-runs/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(response => response.status === 404 ? null : readResponse(response))
      .then(run => { if (run && !controller.signal.aborted && !busy.current && !started.current) { setResult(run); setStatus('complete') } })
      .catch(reason => { if (!controller.signal.aborted) setError(`Could not restore the last run: ${reason.message}`) })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!finishing) return
    const timer = finishing === 'store'
      ? setTimeout(() => setFinishing('documents'), storeRevealMs)
      : setTimeout(() => setFinishing(null), 1600 + 240 * Math.max(0, (result?.documents.length ?? 1) - 1))
    return () => clearTimeout(timer)
  }, [finishing, result])

  async function start(settings, documents) {
    if (busy.current) return false
    busy.current = true
    setStatus('running'); setError(''); setFinishing(null); setCompleted([]); setDraft(null)
    const payload = { settings: { ...settings }, documents: documents.map(doc => ({ clientId: doc.id, name: doc.name, text: doc.text })) }
    setRequestSettings(payload.settings)
    setActiveDocumentIds(payload.documents.map(doc => doc.clientId))
    started.current = true
    try {
      // Each stage is shown with its own output as soon as the backend finishes it.
      const run = await streamPipeline('/api/ingestion-runs', payload, { stages: stageOrder, onProgress: ({ stage, done, output }) => {
        setStageId(stage)
        if (done) { setCompleted(current => [...current, stage]); setDraft(output) }
      } })
      setResult(run); setStatus('complete'); setFinishing('store')
      localStorage.setItem(savedRunKey, run.id)
      return true
    } catch (reason) {
      setError(`Ingestion failed: ${reason.message}. Verify that the backend and PostgreSQL are running, then retry.`)
      setStatus('error')
      return false
    } finally { busy.current = false }
  }

  // Deletes every stored run, document and chunk, and forgets the restored result.
  async function clearDatabase() {
    if (busy.current) return false
    busy.current = true
    setError(''); setFinishing(null)
    try {
      const response = await fetch('/api/ingestion-runs', { method: 'DELETE' })
      if (!response.ok) await readResponse(response)
      localStorage.removeItem(savedRunKey)
      setResult(null); setRequestSettings(null); setActiveDocumentIds([]); setStatus('idle')
      return true
    } catch (reason) {
      setError(`Could not clear the database: ${reason.message}`)
      return false
    } finally { busy.current = false }
  }

  const shown = status === 'running' && draft ? draft : result
  const documents = (shown?.documents || []).map(doc => ({ ...doc, paragraphs: doc.text.split(/\r?\n\s*\r?\n/), section: doc.name }))
  function documentStatus(document) {
    if (status === 'running' && activeDocumentIds.includes(document.id)) return 'running'
    return documents.some(doc => doc.id === document.id && doc.text === document.text && doc.name === document.name) ? 'complete' : 'idle'
  }
  return { status, error, runId: result?.id, settings: shown?.settings, requestSettings, documents,
    revealingStore: finishing === 'store', animateCompletion: finishing === 'documents',
    stageId, completedStages: status === 'running' ? completed : result ? stageOrder : [], start, clearDatabase, documentStatus,
  }
}
