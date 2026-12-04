import Icon from '../../components/Icon'
import { splittingMethods } from './chunking'

export default function IngestionConfiguration({ configuration, onChange, editing, status, hasResults, onNewRun, onStart }) {
  const locked = !editing || status === 'running'
  const method = splittingMethods.find(item => item.id === configuration.method)
  return <section className={`ingestion-configuration ${locked ? 'configuration-locked' : ''}`} aria-labelledby="configuration-title">
    <div className="configuration-heading"><div><Icon name="chunks" size={16} /><h2 id="configuration-title">Ingestion configuration</h2></div><span>{status === 'running' ? 'Running · settings locked' : locked ? 'Run settings · locked' : hasResults ? 'Draft · previous results retained' : 'Ready to configure'}</span></div>
    <div className="configuration-content">
      {locked ? <div className="configuration-values"><span><small>Splitting</small><strong>{method.label}</strong></span>{configuration.method === 'words' && <><span><small>Chunk size</small><strong>{configuration.size} words</strong></span><span><small>Overlap</small><strong>{configuration.overlap} words</strong></span></>}</div> : <fieldset className="splitting-controls"><label>Splitting method<select aria-label="Splitting method" value={configuration.method} onChange={e => onChange({ ...configuration, method: e.target.value })}>{splittingMethods.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label><label>Words per chunk<select disabled={configuration.method !== 'words'} aria-label="Words per chunk" value={configuration.method === 'words' ? configuration.size : ''} onChange={e => onChange({ ...configuration, size: Number(e.target.value) })}><option value="" disabled>Not used</option>{[15, 30, 50, 80].map(size => <option key={size}>{size}</option>)}</select></label><label>Overlap (words)<select disabled={configuration.method !== 'words'} aria-label="Overlap (words)" value={configuration.method === 'words' ? configuration.overlap : ''} onChange={e => onChange({ ...configuration, overlap: Number(e.target.value) })}><option value="" disabled>Not used</option>{[0, 5, 10].map(size => <option key={size}>{size}</option>)}</select></label></fieldset>}
      <div className="configuration-action">{status === 'running' ? <span className="configuration-running"><span />Ingesting documents</span> : editing ? <button className="start-ingestion" onClick={onStart}><Icon name="play" size={14} />Start ingestion</button> : <button className="step-button" onClick={onNewRun}><Icon name="reset" size={14} />New ingestion run</button>}</div>
      {!locked && <p>{method.description} Settings lock when ingestion starts.</p>}
    </div>
  </section>
}
