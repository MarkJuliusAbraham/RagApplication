import Icon from './Icon'
import { stages } from '../data/demo'
import { describeStage } from '../features/ingestion/chunking'

function StageNode({ stage, selected, completed, running, onSelect }) {
  return <button className={`stage-node ${stage.role} ${selected ? 'selected' : ''} ${running ? 'running' : ''}`} onClick={() => onSelect(stage.id)} aria-pressed={selected}>
    {selected && <svg className="selection-outline" aria-hidden="true"><rect pathLength="1000" /></svg>}
    <span className="node-heading"><Icon name={stage.icon} size={22} /><span className={`node-state ${completed ? 'done' : ''}`}>{completed ? <Icon name="check" size={12} /> : String(stages.filter(s => s.lane === stage.lane).findIndex(s => s.id === stage.id) + 1).padStart(2, '0')}</span></span>
    <strong>{stage.title}</strong><span className="node-detail">{stage.detail}</span>
    <span className="node-foot">{stage.id === 'store' ? 'PostgreSQL + pgvector' : stage.id === 'embeddings' ? 'Embedding model' : stage.id === 'answer' ? 'Language model output' : 'Inspect stage'}<Icon name="arrow" size={13} /></span>
  </button>
}
export default function Pipeline({ ingestionActive, documents, splitting, lane, selected, completed, running, onSelect }) {
  return <section className={`pipeline ${ingestionActive ? 'ingestion-active' : ''}`} aria-label="Interactive RAG pipeline">
    <div className="canvas-top"><span><span className="live-dot" />{ingestionActive ? 'INGESTION RUNNING' : 'INTERACTIVE PIPELINE'}</span><span>Select stage for details <Icon name="info" size={14} /></span></div>
    <div className="flow-lane">
      <div className="flow-row">{stages.filter(s => s.lane === lane).map((stage, i) => <div className="node-slot" key={stage.id}><StageNode stage={describeStage(stage, documents, splitting)} selected={selected === stage.id} completed={completed.includes(stage.id)} running={running && selected === stage.id} onSelect={onSelect} />{i < 3 && <span className="connector" aria-hidden="true"><Icon name="arrow" size={17} /></span>}</div>)}</div>
    </div>
    <div className="canvas-bottom"><div className="legend"><span><i className="key process" />Processing</span><span><i className="key data" />Data</span><span><i className="key storage" />Storage</span><span><i className="key view" />Display</span></div><span>Arrows: data flow</span></div>
  </section>
}
