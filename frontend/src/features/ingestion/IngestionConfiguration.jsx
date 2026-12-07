import { useState } from 'react'
import Icon from '../../components/Icon'
import { sizeOptions, splittingMethods } from '../chunking/chunking'

// The two destructive actions, each confirmed in place before it runs.
const clearActions = {
  results: { label: 'Clear results', icon: 'reset', question: 'Delete all runs and chunks? Uploaded files stay.' },
  database: { label: 'Clear database', icon: 'database', question: 'Delete all runs, chunks and uploaded files?' },
}

// Every state (editing, locked, running, confirming) renders the same elements in the same
// places; only their text and disabled state change, so the card never shifts.
// The method's description is shown as a tooltip and in the Split stage's details.
export default function IngestionConfiguration({ configuration, onChange, editing, status, hasResults, onNewRun, onStart, onClear }) {
  const [confirming, setConfirming] = useState(null)
  const running = status === 'running'
  const locked = !editing || running
  const method = splittingMethods.find(item => item.id === configuration.method)
  const sizing = sizeOptions[configuration.method]
  const usesOverlap = configuration.method === 'words'
  // Switching method resets size and overlap to that method's defaults; overlap is words-only.
  function chooseMethod(id) {
    onChange({ ...configuration, method: id, size: sizeOptions[id]?.initial ?? configuration.size, overlap: id === 'words' ? configuration.overlap : 0 })
  }
  // One row: title and status, the three settings, the run action, then the clear actions.
  return <section className="ingestion-configuration" aria-labelledby="configuration-title">
    <div className="configuration-title"><h2 id="configuration-title"><Icon name="chunks" size={15} />Ingestion configuration</h2><span className="configuration-status">{running ? 'Running, settings locked' : locked ? 'Settings locked for this run' : hasResults ? 'Draft, previous results kept' : 'Ready to configure'}</span></div>
    <fieldset className="splitting-controls" disabled={locked}>
      <label title={method.description}>Splitting method<select value={configuration.method} onChange={e => chooseMethod(e.target.value)}>{splittingMethods.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      <label>{sizing?.label || 'Chunk size'}<select disabled={!sizing} value={sizing ? configuration.size : ''} onChange={e => onChange({ ...configuration, size: Number(e.target.value) })}><option value="" disabled>Not used</option>{sizing?.choices.map(size => <option key={size}>{size}</option>)}</select></label>
      <label>Overlap (words)<select disabled={!usesOverlap} value={usesOverlap ? configuration.overlap : ''} onChange={e => onChange({ ...configuration, overlap: Number(e.target.value) })}><option value="" disabled>Not used</option>{[0, 5, 10].map(size => <option key={size}>{size}</option>)}</select></label>
    </fieldset>
    <div className="configuration-action">{running
      ? <span className="configuration-running"><span />Ingesting documents</span>
      : editing
        ? <button className="start-ingestion" onClick={onStart}><Icon name="play" size={14} />Start ingestion</button>
        : <button className="step-button" onClick={onNewRun}><Icon name="reset" size={14} />New ingestion run</button>}</div>
    <div className="configuration-clear">{confirming
      ? <><span className="configuration-confirm" title={clearActions[confirming].question}>{clearActions[confirming].question}</span>
          <button className="step-button" onClick={() => { setConfirming(null); onClear(confirming) }}>Yes, {clearActions[confirming].label.toLowerCase()}</button>
          <button className="step-button" onClick={() => setConfirming(null)}>Cancel</button></>
      : Object.entries(clearActions).map(([id, action]) =>
          <button key={id} className="step-button" disabled={running} onClick={() => setConfirming(id)}><Icon name={action.icon} size={14} />{action.label}</button>)}</div>
  </section>
}
