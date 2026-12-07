import { useEffect, useState } from 'react'
import Icon from './components/Icon'
import Pipeline from './features/pipeline/Pipeline'
import Inspector from './features/pipeline/Inspector'
import { stages } from './data/demo'
import useIngestion from './features/ingestion/useIngestion'
import IngestionConfiguration from './features/ingestion/IngestionConfiguration'
import { defaultSplitting } from './features/chunking/chunking'
import useQuery from './features/query/useQuery'
import './App.css'

export default function App() {
  const ingestion = useIngestion()
  const query = useQuery()
  const [inspectedStage, setSelected] = useState('documents')
  const [documentId, setDocumentId] = useState(null)
  const [question, setQuestion] = useState('')
  const [topK, setTopK] = useState(3)
  const [stagedDocuments, setStagedDocuments] = useState([])
  const [configuration, setConfiguration] = useState(defaultSplitting)
  const [editingConfiguration, setEditingConfiguration] = useState(false)
  const splitting = ingestion.settings || defaultSplitting
  const sources = [...stagedDocuments, ...ingestion.documents.filter(saved => !stagedDocuments.some(doc => doc.id === saved.id))]
  const documents = sources.map(doc => ({ ...doc, chunks: ingestion.documents.find(saved => saved.id === doc.id && saved.text === doc.text)?.chunks || [] }))
  const document = documents.find(d => d.id === documentId) || documents[0]
  // While a pipeline runs, the backend's progress events decide which stage is highlighted.
  const inspectedLane = stages.find(stage => stage.id === inspectedStage).lane
  const selected = ingestion.status === 'running' && inspectedLane === 'ingestion' ? ingestion.stageId
    : query.status === 'running' && inspectedLane === 'query' ? query.stageId : inspectedStage
  const activeLane = stages.find(stage => stage.id === selected).lane
  const pipelineRunning = activeLane === 'ingestion' ? ingestion.status === 'running' : query.status === 'running'

  async function startIngestion() {
    setSelected('documents')
    setEditingConfiguration(false)
    query.reset()
    const succeeded = await ingestion.start(configuration, documents)
    // Stay on Store while its rows finish appearing; the effect below then returns to Documents.
    if (succeeded) setSelected('store'); else setEditingConfiguration(true)
  }
  // Once the stored rows are shown, go back to Documents, where each document is marked as chunked.
  useEffect(() => { if (ingestion.animateCompletion) setSelected('documents') }, [ingestion.animateCompletion])

  // Both actions wipe the database. "results" keeps the uploaded files for another run;
  // "database" also removes them, so documents must be uploaded again.
  async function clear(action) {
    if (await ingestion.clearDatabase()) {
      query.reset()
      if (action === 'database') { setStagedDocuments([]); setDocumentId(null) }
      setSelected('documents'); setEditingConfiguration(true)
    }
  }

  function selectDocument(id) { setDocumentId(id) }
  function showSource(id) { setDocumentId(id); setSelected('documents') }
  // Runs the query pipeline on the backend; its progress events move the highlighted stage.
  async function runQuestion(event) {
    event.preventDefault()
    setSelected('question')
    if (await query.ask(ingestion.runId, question.trim(), topK)) setSelected('answer')
  }

  return <main className="demo-page">
    <header className="demo-header">
      <div><h1>Retrieval-augmented generation</h1><p>Document ingestion, vector retrieval, and response generation.</p></div>
    </header>
    <div className="pipeline-tabs" role="tablist" aria-label="Pipeline phase" onKeyDown={event => {
      const tabs = Array.from(event.currentTarget.querySelectorAll('[role="tab"]'))
      const current = tabs.indexOf(event.target)
      if (current < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
      event.preventDefault()
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : (current + 1) % 2
      tabs[next].focus()
      tabs[next].click()
    }}>
      {[['ingestion', 'Document Ingestion', 'documents'], ['query', 'Query Pipeline', 'question']].map(([lane, label, firstStage]) =>
        <button key={lane} role="tab" id={lane + '-tab'} aria-selected={activeLane === lane} aria-controls={lane + '-panel'} tabIndex={activeLane === lane ? 0 : -1} onClick={() => setSelected(firstStage)}><Icon name={lane === 'ingestion' ? 'database' : 'search'} size={17} />{label}</button>
      )}
    </div>
    <section role="tabpanel" id={activeLane + '-panel'} aria-labelledby={activeLane + '-tab'} tabIndex={0}>
    {activeLane === 'ingestion' && <IngestionConfiguration configuration={ingestion.status === 'running' ? ingestion.requestSettings : editingConfiguration || !ingestion.settings ? configuration : ingestion.settings} onChange={setConfiguration} editing={editingConfiguration || !ingestion.settings} status={ingestion.status} hasResults={!!ingestion.settings} onNewRun={() => { setConfiguration({ ...ingestion.settings }); setEditingConfiguration(true) }} onStart={startIngestion} onClear={clear} />}
    {ingestion.error && <div className="ingestion-error" role="alert">{ingestion.error}</div>}
    <Pipeline active={pipelineRunning} documents={documents} splitting={splitting} lane={activeLane} selected={selected} completed={activeLane === 'ingestion' ? ingestion.completedStages : query.completedStages} running={pipelineRunning} onSelect={setSelected} />
    {activeLane === 'query' && <form className="question-bar" onSubmit={runQuestion}>
      <Icon name="question" size={22} />
      <div className="question-input"><label htmlFor="question">{ingestion.runId ? 'Ask about the ingested documents' : 'Ingest documents before asking a question'}</label><input id="question" value={question} maxLength={1000} placeholder="Can I work remotely from another country?" onChange={e => setQuestion(e.target.value)} /></div>
      <label className="top-k">Top K <select value={topK} onChange={e => setTopK(Number(e.target.value))}>{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => <option key={n}>{n}</option>)}</select></label>
      <button type="submit" className="ask-button" disabled={!ingestion.runId || !question.trim() || query.status === 'running'}>{query.status === 'running' ? 'Running…' : 'Run query pipeline'}<Icon name="arrow" size={16} /></button>
    </form>}
    {activeLane === 'query' && query.error && <div className="ingestion-error" role="alert">{query.error}</div>}
    {activeLane === 'ingestion' && document && <section className="selected-document-card" aria-label="Selected document">
      <span className="selected-document-icon"><Icon name="files" size={22} /></span>
      <div className="selected-document-field"><label htmlFor="selected-document">Selected document</label><div className="document-select-control"><select id="selected-document" value={document.id} onChange={event => selectDocument(event.target.value)}>{documents.map(doc => <option value={doc.id} key={doc.id}>{doc.name}</option>)}</select><Icon name="chevron" size={15} /></div></div>
      <div className="selected-document-metadata"><strong>{ingestion.status === 'running' ? 'Ingesting…' : ingestion.settings ? `${document.chunks.length} chunks` : 'Not ingested'}</strong><span>{new TextEncoder().encode(document.text).length} bytes · Markdown</span></div>
    </section>}
    <Inspector key={selected} selected={selected} document={document} documents={documents} splitting={splitting} ingestion={ingestion} onDocumentsAdd={files => { setStagedDocuments(current => [...current, ...files]); if (files.length) { setDocumentId(files[0].id); setEditingConfiguration(true) } }} onDocumentSelect={selectDocument} query={query.result} queryRunning={query.status === 'running'} onSource={showSource} />
    </section>
    <footer>Both pipelines run on the Java backend with Spring AI, Gemini and PostgreSQL + pgvector.</footer>
  </main>
}
