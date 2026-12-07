# Wipes the local development database.
#
#   .\reset-db.ps1            Delete every run, document and chunk. The backend can keep running.
#   .\reset-db.ps1 -Schema    Delete the whole database volume and start fresh. Use this after
#                             editing a migration; restart the backend afterwards so Flyway
#                             recreates the tables.
param([switch]$Schema)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if ($Schema) {
    docker compose down -v
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    docker compose up -d --wait postgres
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    Write-Host 'Database recreated. Restart the backend so Flyway creates the tables.'
} else {
    docker compose exec -T postgres psql -U rag -d rag -v ON_ERROR_STOP=1 `
        -c 'TRUNCATE rag.document_chunks, rag.documents, rag.ingestion_runs'
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    Write-Host 'All runs, documents and chunks deleted.'
}
