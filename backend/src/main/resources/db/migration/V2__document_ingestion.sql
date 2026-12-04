CREATE TABLE rag.documents (
    id uuid PRIMARY KEY,
    fingerprint varchar(64) NOT NULL UNIQUE,
    filename varchar(255) NOT NULL,
    content_type varchar(100) NOT NULL,
    original_text text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE rag.ingestion_runs (
    id uuid PRIMARY KEY,
    request_fingerprint varchar(64) NOT NULL,
    splitting_method varchar(20) NOT NULL CHECK (splitting_method IN ('paragraph', 'sentence', 'words')),
    chunk_size integer NOT NULL CHECK (chunk_size BETWEEN 1 AND 2000),
    overlap_words integer NOT NULL CHECK (overlap_words >= 0 AND overlap_words < chunk_size),
    status varchar(20) NOT NULL CHECK (status = 'CHUNKED'),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE rag.ingestion_documents (
    run_id uuid NOT NULL REFERENCES rag.ingestion_runs(id),
    document_id uuid NOT NULL REFERENCES rag.documents(id),
    client_id varchar(100) NOT NULL,
    position integer NOT NULL,
    PRIMARY KEY (run_id, document_id),
    UNIQUE (run_id, client_id)
);

CREATE TABLE rag.document_chunks (
    id uuid PRIMARY KEY,
    run_id uuid NOT NULL,
    document_id uuid NOT NULL,
    position integer NOT NULL CHECK (position > 0),
    start_offset integer NOT NULL CHECK (start_offset >= 0),
    end_offset integer NOT NULL CHECK (end_offset > start_offset),
    chunk_text text NOT NULL,
    embedding public.vector,
    FOREIGN KEY (run_id, document_id) REFERENCES rag.ingestion_documents(run_id, document_id),
    UNIQUE (run_id, document_id, position)
);

CREATE INDEX document_chunks_document_idx ON rag.document_chunks(document_id);
