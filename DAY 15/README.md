# DAY 15: PulseWorks RAG

Express API for uploading TXT documents, embedding their chunks with Gemini, storing vectors in Pinecone, and answering questions from retrieved context.

## Setup

1. Install dependencies with `npm install`.
2. Create a `.env` file with `GEMINI_API_KEY`, `PINECONE_API_KEY`, and `PINECONE_INDEX`.
3. Configure the Pinecone index with 1536 dimensions and cosine similarity.
4. Start the API with `npm start`. It listens on port 5000.

## API

- `POST /api/documents/upload`: multipart form-data with a TXT file under the `document` field.
- `POST /api/documents/ask`: JSON body such as `{"question":"What is in the uploaded document?"}`.
