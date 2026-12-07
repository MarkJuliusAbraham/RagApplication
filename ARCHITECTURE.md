# How it works

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 320}}}%%
flowchart TB
    subgraph ING["Ingestion · IngestionService"]
        direction LR
        IR(["<b>Request</b><br/>POST /api/ingestion-runs<br/>files + splitting settings<br/><i>IngestionController</i>"])
        I1["<b>Split documents into chunks</b><br/>picks the strategy for the chosen method<br/>(paragraph, sentence, words, characters)<br/>and cuts each document with it<br/><i>DocumentSplitter → SplitStrategyResolver<br/>→ SplitStrategy</i>"]
        I2["<b>Embed each chunk</b><br/>sends chunk texts in batches of 100<br/>to the Gemini embedding model;<br/>each chunk becomes 768 numbers<br/><i>ChunkEmbedder → EmbeddingModel</i>"]
        I3[("<b>Save chunks and vectors</b><br/>one row per chunk: text + vector<br/>in PostgreSQL with pgvector<br/><i>IngestionRepository</i>")]
        IS(["<b>Response</b><br/>Server-Sent Events:<br/>progress after each step,<br/>then the saved run<br/><i>PipelineEvents</i>"])
        IR --> I1 --> I2 --> I3 --> IS
    end

    ING ~~~ QRY

    subgraph QRY["Query · QueryService"]
        direction LR
        QR(["<b>Request</b><br/>POST /api/ingestion-runs/{id}/query<br/>question + top K<br/><i>QueryController</i>"])
        Q1["<b>Embed the question</b><br/>same Gemini embedding model,<br/>so the question is 768 numbers too<br/><i>EmbeddingModel</i>"]
        Q2[("<b>Find the closest chunks</b><br/>pgvector sorts the run's chunks<br/>by cosine distance to the question<br/>and keeps the top K<br/><i>ChunkRetriever</i>")]
        Q3["<b>Build the prompt</b><br/>numbered chunks + the question<br/>in one message<br/><i>ContextualQueryAugmenter</i>"]
        Q4["<b>Generate the answer</b><br/>Gemini chat model answers<br/>only from those chunks<br/><i>ChatClient</i>"]
        QS(["<b>Response</b><br/>Server-Sent Events:<br/>progress after each step,<br/>then the answer<br/><i>PipelineEvents</i>"])
        QR --> Q1 --> Q2 --> Q3 --> Q4 --> QS
    end
```
