import { useEffect, useState } from 'react'
import Icon from './components/Icon'
import Pipeline from './components/Pipeline'
import Inspector from './components/Inspector'
import { documents as sourceDocuments, examples, stages } from './data/demo'
import DocumentSummary from './features/ingestion/DocumentSummary'
import useIngestion from './features/ingestion/useIngestion'
import IngestionConfiguration from './features/ingestion/IngestionConfiguration'
import { buildCorpus, defaultSplitting, resolveExample } from './features/ingestion/chunking'
import './App.css'

export default function App() {
  const ingestion = useIngestion()
  const [inspectedStage, setSelected] = useState('documents')
  const [documentId, setDocumentId] = useState('remote')
  const [completed, setCompleted] = useState([])
  const [running, setRunning] = useState(false)
  const [cursor, setCursor] = useState(-1)
  const [exampleIndex, setExampleIndex] = useState(0)
  const [topK, setTopK] = useState(3)
  const [stagedDocuments, setStagedDocuments] = useState(sourceDocuments)
  const [configuration, setConfiguration] = useState(defaultSplitting)
  const [editingConfiguration, setEditingConfiguration] = useState(false)
  const splitting = ingestion.settings || defaultSplitting
  const sources = [...stagedDocuments, ...ingestion.documents.filter(saved => !stagedDocuments.some(doc => doc.id === saved.id))]
  const documents = sources.map(doc => ({ ...doc, chunks: ingestion.documents.find(saved => saved.id === doc.id && saved.text === doc.text)?.chunks || [] }))
  const document = documents.find(d => d.id === documentId) || documents[0]
  const example = resolveExample(examples[exampleIndex], buildCorpus(sourceDocuments, defaultSplitting))
  const selected = ingestion.status === 'running' && stages.find(stage => stage.id === inspectedStage).lane === 'ingestion'
    ? ingestion.stageId : inspectedStage
  const activeLane = stages.find(stage => stage.id === selected).lane
  const laneStart = activeLane === 'ingestion' ? 0 : 4
  const laneEnd = laneStart + 4

  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => {
      const next = cursor + 1
      if (next >= laneEnd) { setRunning(false); return }
      setCursor(next)
      setSelected(stages[next].id)
      setCompleted(stages.slice(laneStart, next + 1).map(s => s.id))
    }, cursor === -1 ? 100 : 2200)
    return () => clearTimeout(timer)
  }, [running, cursor, laneStart, laneEnd])

  async function startIngestion() {
    setRunning(false)
    setCompleted([])
    setSelected('documents')
    setCursor(0)
    setEditingConfiguration(false)
    const succeeded = await ingestion.start(configuration, documents)
    if (!succeeded) setEditingConfiguration(true)
  }

  function selectStage(id) {
    setRunning(false)
    setSelected(id)
    setCursor(stages.findIndex(stage => stage.id === id))
  }
  function reset() {
    if (activeLane === 'ingestion') { ingestion.reset(); setEditingConfiguration(true) }
    setRunning(false); setCursor(laneStart - 1); setCompleted([]); setSelected(stages[laneStart].id)
  }
  function advance() {
    setRunning(false)
    const next = cursor >= laneEnd - 1 ? laneStart : cursor + 1
    setCursor(next); setSelected(stages[next].id)
    setCompleted(stages.slice(laneStart, next + 1).map(s => s.id))
  }
  function play() {
    if (running) { setRunning(false); return }
    if (cursor >= laneEnd - 1) { setCursor(laneStart - 1); setCompleted([]) }
    setRunning(true)
  }
  function chooseQuestion(index) {
    setExampleIndex(index); setDocumentId(examples[index].doc)
    setCompleted([]); setCursor(3); setSelected('question'); setRunning(false)
  }
  function selectDocument(id) {
    setDocumentId(id)
    setRunning(false)
  }
  function showSource(id) { setDocumentId(id); selectStage('documents') }
  function runQuestion() {
    setSelected('question'); setCursor(4)
    setCompleted(['question']); setRunning(true)
  }

  return <main className="demo-page">
    <header className="demo-header">
      <div><h1>Retrieval-augmented generation</h1><p>Document ingestion, vector retrieval, and response generation.</p></div>
      <div className="playback">
        <button className="reset-button" disabled={ingestion.status === 'running'} onClick={reset}><Icon name="reset" size={16} />Reset</button>
        <button className="step-button" disabled={activeLane === 'ingestion' && ingestion.status === 'running'} onClick={advance}>Next step<Icon name="chevron" size={14} /></button>
        <button className="primary-button" disabled={activeLane === 'ingestion' && ingestion.status === 'running'} onClick={play}><Icon name={running ? 'pause' : 'play'} size={14} />{running ? 'Pause walkthrough' : cursor < laneStart || cursor === laneEnd - 1 ? 'Play walkthrough' : 'Continue walkthrough'}</button>
      </div>
    </header>
    <DocumentSummary processedCount={documents.filter(doc => ingestion.documentStatus(doc) === 'complete').length} ingestionStatus={ingestion.status} documents={documents} onInspect={() => selectStage('documents')} />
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
        <button key={lane} role="tab" id={lane + '-tab'} aria-selected={activeLane === lane} aria-controls={lane + '-panel'} tabIndex={activeLane === lane ? 0 : -1} onClick={() => { selectStage(firstStage); setCompleted([]); setCursor(lane === 'ingestion' ? -1 : 3) }}><Icon name={lane === 'ingestion' ? 'database' : 'search'} size={17} />{label}</button>
      )}
    </div>
    <section role="tabpanel" id={activeLane + '-panel'} aria-labelledby={activeLane + '-tab'} tabIndex={0}>
    {activeLane === 'ingestion' && <IngestionConfiguration configuration={ingestion.status === 'running' ? ingestion.requestSettings : editingConfiguration || !ingestion.settings ? configuration : ingestion.settings} onChange={setConfiguration} editing={editingConfiguration || !ingestion.settings} status={ingestion.status} hasResults={!!ingestion.settings} onNewRun={() => { setConfiguration({ ...ingestion.settings }); setEditingConfiguration(true) }} onStart={startIngestion} />}
    {ingestion.error && <div className="ingestion-error" role="alert">{ingestion.error}</div>}
    <Pipeline ingestionActive={activeLane === 'ingestion' && ingestion.status === 'running'} documents={documents} splitting={splitting} lane={activeLane} selected={selected} completed={activeLane === 'ingestion' && ingestion.status !== 'idle' ? ingestion.completedStages : completed} running={running || (activeLane === 'ingestion' && ingestion.status === 'running')} onSelect={selectStage} />
    {activeLane === 'query' && <section className="question-bar">
      <Icon name="question" size={22} />
      <div className="question-input"><label htmlFor="demo-question">Example question</label><select id="demo-question" value={exampleIndex} onChange={e => chooseQuestion(Number(e.target.value))}>{examples.map((e, i) => <option value={i} key={e.question}>{e.question}</option>)}</select></div>
      <button onClick={runQuestion} className="ask-button">Run query pipeline<Icon name="arrow" size={16} /></button>
    </section>}
    <section className="selected-document-card" aria-label="Selected document">
      <span className="selected-document-icon"><Icon name="files" size={22} /></span>
      <div className="selected-document-field"><label htmlFor="selected-document">Selected document</label><div className="document-select-control"><select id="selected-document" value={document.id} onChange={event => selectDocument(event.target.value)}>{documents.map(doc => <option value={doc.id} key={doc.id}>{doc.name}</option>)}</select><Icon name="chevron" size={15} /></div></div>
      <div className="selected-document-metadata"><strong>{ingestion.settings ? `${document.chunks.length} chunks` : 'Not ingested'}</strong><span>{new TextEncoder().encode(document.text).length} bytes · Markdown</span></div>
    </section>
    <Inspector key={selected} selected={selected} document={document} documents={documents} splitting={splitting} ingestion={ingestion} onDocumentsAdd={files => { setStagedDocuments(current => [...current, ...files]); if (files.length) { setDocumentId(files[0].id); setEditingConfiguration(true) } }} onDocumentSelect={selectDocument} example={example} topK={topK} onTopK={setTopK} onSource={showSource} />
    </section>
    <footer>Document storage and chunking use the Java backend. Embeddings and the Query Pipeline remain demonstrations.</footer>
  </main>
}
