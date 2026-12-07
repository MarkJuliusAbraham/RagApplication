import Icon from '../../components/Icon'
import { stages } from '../../data/demo'
import { describeStage } from './stages'

function StageNode({ stage, selected, completed, running, onSelect }) {
  return <button className={`stage-node ${stage.role} ${selected ? 'selected' : ''} ${running ? 'running' : ''}`} onClick={() => onSelect(stage.id)} aria-pressed={selected}>
    {selected && <svg className="selection-outline" aria-hidden="true"><rect pathLength="1000" /></svg>}
    <span className="node-heading"><Icon name={stage.icon} size={22} /><span className={`node-state ${completed ? 'done' : ''}`}>{completed ? <Icon name="check" size={12} /> : String(stages.filter(s => s.lane === stage.lane).findIndex(s => s.id === stage.id) + 1).padStart(2, '0')}</span></span>
    <strong>{stage.title}</strong><span className="node-detail">{stage.detail}</span>
  </button>
}
export default function Pipeline({ active, documents, splitting, lane, selected, completed, running, onSelect }) {
  return <section className={`pipeline ${active ? 'ingestion-active' : ''}`} aria-label="Interactive RAG pipeline">
    <div className="canvas-top"><span><span className="live-dot" />{active ? (lane === 'ingestion' ? 'INGESTION RUNNING' : 'QUERY RUNNING') : 'INTERACTIVE PIPELINE'}</span></div>
    <div className="flow-lane">
      <div className="flow-row">{stages.filter(s => s.lane === lane).map((stage, i) => <div className="node-slot" key={stage.id}><StageNode stage={describeStage(stage, documents, splitting)} selected={selected === stage.id} completed={completed.includes(stage.id)} running={running && selected === stage.id} onSelect={onSelect} />{i < 3 && <span className="connector" aria-hidden="true"><Icon name="arrow" size={17} /></span>}</div>)}</div>
    </div>
  </section>
}
