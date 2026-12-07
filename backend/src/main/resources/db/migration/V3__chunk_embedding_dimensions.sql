-- Embeddings come from gemini-embedding-2 at 768 dimensions.
-- Runs saved before embeddings existed keep a null embedding.
ALTER TABLE rag.document_chunks ALTER COLUMN embedding TYPE public.vector(768);
