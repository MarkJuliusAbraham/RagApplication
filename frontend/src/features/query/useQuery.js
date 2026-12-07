import { useState } from 'react'
import streamPipeline from '../pipeline/streamPipeline'

const stageOrder = ['question', 'retrieve', 'prompt', 'answer']

// Sends a question to the backend query pipeline (embed → retrieve → augment → generate).
// result fills in stage by stage while it runs, so each stage can show its own output.
// The whole query takes about 1 s on the backend; each stage is held for 0.8 s so it can be seen.
export default function useQuery() {
  const [result, setResult] = useState(null)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [stageId, setStageId] = useState('question')
  const [completedStages, setCompletedStages] = useState([])

  function onProgress({ stage, done, output }) {
    setStageId(stage)
    if (done) {
      setCompletedStages(current => [...current, stage])
      setResult(current => ({ ...current, ...output }))
    }
  }

  async function ask(runId, question, topK) {
    setStatus('running'); setError(''); setResult(null); setCompletedStages([])
    try {
      setResult(await streamPipeline(`/api/ingestion-runs/${encodeURIComponent(runId)}/query`, { question, topK }, { stages: stageOrder, onProgress, dwellMs: 800 }))
      setStatus('complete')
      return true
    } catch (reason) {
      setError(`Query failed: ${reason.message}`); setStatus('error')
      return false
    }
  }

  function reset() { setResult(null); setStatus('idle'); setError(''); setCompletedStages([]) }
  return { result, status, error, stageId, completedStages, ask, reset }
}
