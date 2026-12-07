import { useState } from 'react'
import useReveal from '../pipeline/useReveal'
import { splittingMethods } from './chunking'

function SourceBoundaries({ document }) {
  const points = [...new Set([0, document.text.length, ...document.chunks.flatMap(chunk => [chunk.start, chunk.end])])].sort((a, b) => a - b)
  return <div className="source-boundaries">{points.slice(0, -1).map((start, i) => {
    const end = points[i + 1]
    const owners = document.chunks.filter(chunk => chunk.start <= start && chunk.end >= end)
    const text = document.text.slice(start, end)
    return owners.length ? <mark key={start} className={`chunk-color-${(owners[0].id - 1) % 4} ${owners.length > 1 ? 'chunk-overlap' : ''}`} title={`Chunk ${owners.map(chunk => chunk.id).join(' + ')}${owners.length > 1 ? ' · overlap' : ''}`}>{text}</mark> : <span key={start}>{text}</span>
  })}</div>
}

export default function ChunkExplorer({ document, splitting, populating }) {
  const [view, setView] = useState('chunks')
  const method = splittingMethods.find(method => method.id === splitting.method)
  // While a run is going, chunks appear one at a time; nothing is shown before it exists.
  const done = useReveal(document.chunks.length, populating)
  const revealing = populating && done < document.chunks.length
  return <div className="chunk-explorer">
    <div className="applied-settings"><strong>Run settings</strong><span>{method.label}{splitting.method === 'words' ? ` · ${splitting.size} words · ${splitting.overlap} overlap` : splitting.method === 'characters' ? ` · ${splitting.size} characters` : ''}</span></div>
    <div className="chunk-preview-heading"><span>{document.name} · <strong>{revealing ? `Splitting… ${done} ${done === 1 ? 'chunk' : 'chunks'} so far` : `${document.chunks.length} chunks`}</strong></span><div className="segmented" aria-label="Chunk visualization"><button aria-pressed={view === 'chunks'} className={view === 'chunks' ? 'active' : ''} onClick={() => setView('chunks')}>Chunk list</button><button aria-pressed={view === 'source'} className={view === 'source' ? 'active' : ''} onClick={() => setView('source')}>Source boundaries</button></div></div>
    {view === 'source' ? <><SourceBoundaries document={document} /><div className="boundary-legend">{document.chunks.map(chunk => <span key={chunk.id} className={`chunk-color-${(chunk.id - 1) % 4}`}>Chunk {String(chunk.id).padStart(2, '0')}</span>)}</div>{splitting.method === 'words' && splitting.overlap > 0 && <p className="splitting-description">Underlined text belongs to overlapping chunks. Hover over a passage to inspect its chunk numbers.</p>}</> : <div className="chunk-list">{document.chunks.slice(0, done).map(chunk => <div className={`chunk chunk-color-${(chunk.id - 1) % 4} ${populating ? 'reveal-done' : ''}`} key={chunk.id}><div className="chunk-label"><span>CHUNK {String(chunk.id).padStart(2, '0')}</span><span>{chunk.words} words</span></div><p>{chunk.text}</p></div>)}</div>}
  </div>
}
