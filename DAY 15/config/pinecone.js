import "dotenv/config";

// Import Pinecone package
import { Pinecone } from "@pinecone-database/pinecone";

// Connect to Pinecone using API key
if (!process.env.PINECONE_API_KEY) {
    throw new Error("PINECONE_API_KEY is required");
}

const pinecone = new Pinecone({
    apiKey: process.env.PINECONE_API_KEY
});

// Export Pinecone client
export default pinecone;