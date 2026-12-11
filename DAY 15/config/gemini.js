import "dotenv/config";

// Import Gemini package
import { GoogleGenAI } from "@google/genai";

// Read API key and connect to Gemini
if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is required");
}

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// Export Gemini client
export default ai;