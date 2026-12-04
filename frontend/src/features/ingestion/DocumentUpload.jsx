import { useState } from 'react'

export default function DocumentUpload({ documents, onAdd, disabled }) {
  const [error, setError] = useState('')
  async function loadFiles(event) {
    const files = [...event.target.files]
    event.target.value = ''
    setError('')
    try {
      if (documents.length + files.length > 20) throw new Error('A batch can contain up to 20 documents.')
      const additions = []
      for (const file of files) {
        if (!/\.(md|txt)$/i.test(file.name)) throw new Error(`${file.name}: select a .md or .txt file.`)
        if (file.name.length > 255 || file.size > 800000) throw new Error(`${file.name}: file is too large (200,000 characters maximum).`)
        const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
        if (!text.trim() || text.includes('\0') || text.length > 200000) throw new Error(`${file.name}: provide non-empty UTF-8 text, up to 200,000 characters.`)
        if ([...documents, ...additions].some(doc => doc.name === file.name && doc.text === text)) continue
        additions.push({ id: crypto.randomUUID(), name: file.name, text, paragraphs: text.split(/\r?\n\s*\r?\n/), section: file.name })
      }
      onAdd(additions)
    } catch (reason) { setError(reason.message) }
  }
  return <div className="upload-control"><label className={`upload-file-button ${disabled ? 'disabled' : ''}`}>Add documents<input type="file" aria-label="Upload documents" multiple accept=".md,.txt,text/plain,text/markdown" disabled={disabled} onChange={loadFiles} /></label><span>UTF-8 .md / .txt · staged until ingestion</span>{error && <p role="alert">{error}</p>}</div>
}
