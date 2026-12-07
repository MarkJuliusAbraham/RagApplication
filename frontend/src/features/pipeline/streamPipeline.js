// POSTs to a pipeline endpoint and reads its Server-Sent Events (see the backend's PipelineEvents),
// then presents the run stage by stage through onProgress:
//   { stage, done: false }         the stage is in progress
//   { stage, done: true, output }  the stage finished; output is what it produced
// Each finished stage stays on screen for at least dwellMs so its results can be seen, then the
// next stage shows as in progress until it finishes too. The order is always the backend's.
// Resolves with the final result, or throws the pipeline's error.
// fetch is used instead of EventSource because EventSource cannot send a POST body.
export default async function streamPipeline(url, body, { stages, onProgress, dwellMs = 2500, timeout = 180000 }) {
  let nextShowAt = 0 // earliest time the next finished stage may be shown
  let lastShown = null
  let finished = false
  function showFinished(stage, output) {
    const at = Math.max(performance.now(), nextShowAt)
    nextShowAt = at + dwellMs
    setTimeout(() => {
      lastShown = stage
      onProgress({ stage, done: true, output })
      setTimeout(() => {
        const next = stages[stages.indexOf(stage) + 1]
        if (!finished && lastShown === stage && next) onProgress({ stage: next, done: false })
      }, dwellMs)
    }, at - performance.now())
  }
  // Waits until every finished stage received so far has been shown.
  const allShown = () => new Promise(resolve => setTimeout(resolve, Math.max(0, nextShowAt - dwellMs - performance.now())))

  onProgress({ stage: stages[0], done: false })
  const response = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(timeout),
  })
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}))
    throw new Error(problem.detail || `Backend returned ${response.status}. Restart the updated Java backend and retry.`)
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) throw new Error('The backend closed the connection before the pipeline finished.')
      buffer += value.replace(/\r\n/g, '\n')
      // Events are separated by a blank line; each has "event:" and "data:" lines.
      let end
      while ((end = buffer.indexOf('\n\n')) >= 0) {
        const lines = buffer.slice(0, end).split('\n')
        buffer = buffer.slice(end + 2)
        const event = lines.find(line => line.startsWith('event:'))?.slice(6).trim()
        const data = lines.filter(line => line.startsWith('data:')).map(line => line.slice(5)).join('\n')
        if (event === 'stage') { const { id, output } = JSON.parse(data); showFinished(id, output) }
        if (event === 'result') { await allShown(); return JSON.parse(data) }
        if (event === 'error') { await allShown(); throw new Error(JSON.parse(data).detail) }
      }
    }
  } finally { finished = true }
}
