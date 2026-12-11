// Import required packages
import express from "express";
import multer from "multer";
import { randomUUID } from "crypto";

// Import Gemini and Pinecone
import ai from "../config/gemini.js";
import pinecone from "../config/pinecone.js";

const router = express.Router();

// Select Pinecone index
if (!process.env.PINECONE_INDEX) {
    throw new Error("PINECONE_INDEX is required");
}
const index = pinecone.index(process.env.PINECONE_INDEX);

// Multer configuration
const upload = multer({
    storage: multer.memoryStorage(),

    // Allow only TXT files
    fileFilter: (req, file, cb) => {
        if (file.originalname.toLowerCase().endsWith(".txt")) {
            cb(null, true);
        } else {
            cb(new Error("Only TXT files are allowed"));
        }
    }
});

// Split text into small chunks
function splitText(text) {
    const words = text.trim().split(/\s+/);
    const chunks = [];

    for (let i = 0; i < words.length; i += 100) {
        chunks.push(words.slice(i, i + 100).join(" "));
    }

    return chunks;
}

// Generate Gemini embeddings
async function generateEmbedding(text, taskType) {
    const response = await ai.models.embedContent({
        model: "gemini-embedding-001",
        contents: text,
        config: {
            taskType: taskType,
            outputDimensionality: 1536
        }
    });

    const values = response.embeddings?.[0]?.values;
    if (!values || values.length !== 1536) {
        throw new Error("Gemini returned an embedding with an unexpected dimension");
    }

    return values;
}


// =====================================
// A. DOCUMENT UPLOAD API
// =====================================

router.post("/upload", upload.single("document"), async (req, res) => {
    try {
        // Check uploaded file
        if (!req.file) {
            return res.status(400).json({
                message: "Please upload a TXT file using the 'document' field"
            });
        }

        // Extract text from uploaded file
        const text = req.file.buffer.toString("utf-8");
        if (!text.trim()) {
            return res.status(400).json({
                message: "The uploaded TXT file is empty"
            });
        }

        // Split text into chunks
        const chunks = splitText(text);

        // Store embeddings in Pinecone
        const records = [];

        for (let i = 0; i < chunks.length; i++) {

            // Generate embedding for each chunk
            const embedding = await generateEmbedding(
                chunks[i],
                "RETRIEVAL_DOCUMENT"
            );

            // Prepare Pinecone record
            records.push({
                id: randomUUID(),
                values: embedding,

                // Store original text as metadata
                metadata: {
                    text: chunks[i],
                    fileName: req.file.originalname
                }
            });
        }

        // Upload records to Pinecone
        await index.upsert(records);

        // Send success response
        res.status(200).json({
            message: "Document uploaded successfully",
            totalChunks: chunks.length
        });

    } catch (error) {
        console.error("Document upload failed:", error);
        res.status(500).json({
            message: "Document upload failed"
        });
    }
});


// =====================================
// B. QUESTION AND ANSWER API
// =====================================

router.post("/ask", async (req, res) => {
    try {
        // Get question from user
        const { question } = req.body;

        if (typeof question !== "string" || !question.trim()) {
            return res.status(400).json({
                message: "Please enter a question"
            });
        }

        // Generate question embedding
        const questionEmbedding = await generateEmbedding(
            question,
            "RETRIEVAL_QUERY"
        );

        // Search Pinecone for top 3 chunks
        const result = await index.query({
            vector: questionEmbedding,
            topK: 3,
            includeMetadata: true
        });

        // Extract matching text
        const context = (result.matches ?? [])
            .map(match => match.metadata?.text)
            .filter(Boolean)
            .join("\n");

        // Generate answer using Gemini and the retrieved document context
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Answer the question using only the provided context. If the answer is not available, say you don't know.\n\nContext:\n${context || "No relevant document content was found."}\n\nQuestion: ${question}`
        });

        // Extract final answer
        const answer = response.text;
        if (!answer) {
            throw new Error("Gemini returned an empty answer");
        }

        // Send answer to user
        res.status(200).json({
            question,
            answer
        });

    } catch (error) {
        console.error("Question answering failed:", error);
        res.status(500).json({
            message: "Question answering failed"
        });
    }
});

router.use((error, req, res, next) => {
    if (error.message === "Only TXT files are allowed") {
        return res.status(400).json({ message: error.message });
    }

    if (error instanceof multer.MulterError) {
        return res.status(400).json({ message: error.message });
    }

    console.error("Document request failed:", error);
    return res.status(500).json({ message: "Document request failed" });
});

export default router;