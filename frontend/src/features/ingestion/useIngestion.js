import { useEffect, useRef, useState } from 'react'

const savedRunKey = 'rag.lastIngestionRun'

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
  const [animateCompletion, setAnimateCompletion] = useState(false)
  const requestRef = useRef(null)
  const busy = useRef(false)

  useEffect(() => {
    const id = localStorage.getItem(savedRunKey)
    if (!id) return
    const controller = new AbortController()
    fetch(`/api/ingestion-runs/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(response => response.status === 404 ? null : readResponse(response))
      .then(run => { if (run && !controller.signal.aborted && !busy.current && !requestRef.current) { setResult(run); setStatus('complete') } })
      .catch(reason => { if (!controller.signal.aborted) setError(`Could not restore the last run: ${reason.message}`) })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!animateCompletion) return
    const timer = setTimeout(() => setAnimateCompletion(false), 2100)
    return () => clearTimeout(timer)
  }, [animateCompletion])

  async function start(settings, documents) {
    if (busy.current) return false
    busy.current = true
    setStatus('running'); setError(''); setAnimateCompletion(false)
    const payload = { settings: { ...settings }, documents: documents.map(doc => ({ clientId: doc.id, name: doc.name, text: doc.text })) }
    setRequestSettings(payload.settings)
    setActiveDocumentIds(payload.documents.map(doc => doc.clientId))
    const fingerprint = JSON.stringify(payload)
    if (requestRef.current?.fingerprint !== fingerprint) requestRef.current = { fingerprint, request: { id: crypto.randomUUID(), ...payload } }
    try {
      const response = await fetch('/api/ingestion-runs', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestRef.current.request), signal: AbortSignal.timeout(30000),
      })
      const run = await readResponse(response)
      setResult(run); setStatus('complete'); setAnimateCompletion(true)
      localStorage.setItem(savedRunKey, run.id)
      return true
    } catch (reason) {
      setError(`Ingestion failed: ${reason.message}. Verify that the backend and PostgreSQL are running, then retry.`)
      setStatus('error')
      return false
    } finally { busy.current = false }
  }

  const documents = (result?.documents || []).map(doc => ({ ...doc, paragraphs: doc.text.split(/\r?\n\s*\r?\n/), section: doc.name }))
  function documentStatus(document) {
    if (status === 'running' && activeDocumentIds.includes(document.id)) return 'running'
    return documents.some(doc => doc.id === document.id && doc.text === document.text && doc.name === document.name) ? 'complete' : 'idle'
  }
  return { status, error, settings: result?.settings, requestSettings, documents, animateCompletion,
    stageId: 'chunks', completedStages: result ? ['documents', 'chunks'] : [], start, documentStatus,
    reset: () => { setError(''); setAnimateCompletion(false) },
  }
}
