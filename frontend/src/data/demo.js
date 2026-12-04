const sampleDocuments = [
  { id: 'remote', name: 'remote-work.md', size: '2.4 KB', section: 'Working from anywhere', paragraphs: [
    'At Northstar, employees can work remotely up to three days per week. Teams choose two shared office days to make collaboration easier.',
    'Employees may work from another country for up to 20 working days per year, with manager approval. Requests should be submitted at least two weeks before travel.',
    'All remote employees receive a one-time home office allowance of $750. This can be used for a desk, chair, monitor, or other ergonomic equipment.',
  ] },
  { id: 'benefits', name: 'employee-benefits.md', size: '1.8 KB', section: 'Benefits at Northstar', paragraphs: [
    'Every Northstar employee receives an annual learning budget of $1,200 for courses, books, and conferences. Discuss your learning goals with your manager before making a purchase.',
    'Northstar offers 25 days of paid vacation per year. Unused vacation days can be carried forward, up to a maximum of five days.',
    'Employees have access to a monthly wellness allowance of $80 for fitness, meditation, and other wellbeing activities.',
  ] },
  { id: 'onboarding', name: 'getting-started.md', size: '1.2 KB', section: 'Your first week', paragraphs: [
    'Welcome to Northstar. On your first day, your buddy will help you set up your accounts and introduce you to the team.',
    'Your first week includes a product walkthrough, a security orientation, and a conversation about your goals with your manager.',
    'Request equipment through the IT portal. Standard laptops arrive within three working days of an approved request.',
  ] },
]
export const documents = sampleDocuments.map(document => ({ ...document, text: document.paragraphs.join('\n\n') }))

export const stages = [
  { id: 'documents', title: 'Documents', detail: 'Source documents', icon: 'files', role: 'storage', lane: 'ingestion', explanation: 'Document source', body: 'Three sample Markdown documents form the source corpus. Their text is segmented, embedded, and stored for retrieval. The language model is not retrained during ingestion.', input: '3 Markdown files', output: 'Document text', fact: 'The model is not being trained on these files.' },
  { id: 'chunks', title: 'Split into chunks', detail: 'Paragraph-based chunks', icon: 'chunks', role: 'process', lane: 'ingestion', explanation: 'Document chunking', body: 'Source text is divided into passages for independent embedding and retrieval. This demonstration splits at paragraph boundaries. Overlapping chunks can preserve context across boundaries in other chunking strategies.', input: 'Document text', output: '9 sample chunks', fact: 'This demo uses paragraph boundaries. Chunk sizes and overlaps are illustrative.' },
  { id: 'embeddings', title: 'Create embeddings', detail: 'Text → vector', icon: 'vector', role: 'process', lane: 'ingestion', explanation: 'Embedding generation', body: 'An embedding model converts each passage into a vector. Passages with similar meanings tend to have vectors that are close together, even when they use different words.', input: '9 text chunks', output: '9 embedding vectors', fact: 'The visualized values are synthetic. A real model produces the embeddings.' },
  { id: 'store', title: 'Store in pgvector', detail: 'Text + vectors + metadata', icon: 'database', role: 'storage', lane: 'ingestion', explanation: 'Vector persistence', body: 'PostgreSQL stores each chunk alongside its source metadata and embedding. The pgvector extension adds vector types and similarity search. It does not create the embeddings.', input: 'Chunks + embeddings', output: 'Indexed document chunks', fact: 'Retrieved text is passed to the generator; embedding vectors are used for retrieval.' },
  { id: 'question', title: 'Embed question', detail: 'Query → vector', icon: 'question', role: 'process', lane: 'query', explanation: 'Query embedding', body: 'Query text is embedded using the same model as the document chunks. The resulting vector is compared with stored embeddings during retrieval.', input: 'Query text', output: '1 query vector', fact: 'The question and documents must use compatible embeddings.' },
  { id: 'retrieve', title: 'Retrieve context', detail: 'Vector similarity search', icon: 'search', role: 'process', lane: 'query', explanation: 'Similarity retrieval', body: 'A vector similarity search ranks the stored passages against the question vector. The top matching chunks become context for the language model.', input: 'Query vector + stored vectors', output: 'Top matching chunks', fact: 'Similarity measures closeness, not the probability an answer is correct.' },
  { id: 'prompt', title: 'Augment prompt', detail: 'Question + evidence', icon: 'prompt', role: 'data', lane: 'query', explanation: 'Prompt assembly', body: 'The retrieved passages are added to a prompt with the original question and instructions. This is the augmentation in retrieval-augmented generation.', input: 'Question + retrieved text', output: 'Grounded prompt', fact: 'Instructions encourage grounded answers, but do not guarantee factual accuracy.' },
  { id: 'answer', title: 'Generate answer', detail: 'Response + citations', icon: 'sparkles', role: 'view', lane: 'query', explanation: 'Response generation', body: 'The augmented prompt is submitted to a language model. Its response references the retrieved source passages. This demonstration displays a scripted response.', input: 'Augmented prompt → LLM', output: 'Answer + citations', fact: 'Every answer here is a scripted example. No model is connected.' },
]
export const examples = [
  { question: 'Can I work remotely from another country?', doc: 'remote', matches: [{ doc: 'remote', chunk: 1, score: .92 }, { doc: 'remote', chunk: 0, score: .84 }, { doc: 'remote', chunk: 2, score: .61 }], answer: 'Yes. You can work from another country for up to 20 working days per year, with your manager’s approval. Submit your request at least two weeks before you travel.', citation: 'remote-work.md · chunk 02' },
  { question: 'What is my annual learning budget?', doc: 'benefits', matches: [{ doc: 'benefits', chunk: 0, score: .95 }, { doc: 'benefits', chunk: 2, score: .63 }, { doc: 'onboarding', chunk: 1, score: .52 }], answer: 'You have an annual learning budget of $1,200 for courses, books, and conferences. Discuss your learning goals with your manager before purchasing.', citation: 'employee-benefits.md · chunk 01' },
  { question: 'How do I get a laptop?', doc: 'onboarding', matches: [{ doc: 'onboarding', chunk: 2, score: .94 }, { doc: 'onboarding', chunk: 0, score: .73 }, { doc: 'remote', chunk: 2, score: .58 }], answer: 'Request equipment through the IT portal. A standard laptop arrives within three working days after the request is approved.', citation: 'getting-started.md · chunk 03' },
]
export function vectorValues(seed = 0) {
  return Array.from({ length: 48 }, (_, i) => Math.sin((i + 1) * 7.13 + seed * 2.7) * .88)
}
