-- Allow the deliberately bad "characters" splitting method.
ALTER TABLE rag.ingestion_runs DROP CONSTRAINT ingestion_runs_splitting_method_check;
ALTER TABLE rag.ingestion_runs ADD CONSTRAINT ingestion_runs_splitting_method_check
    CHECK (splitting_method IN ('paragraph', 'sentence', 'words', 'characters'));
