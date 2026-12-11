// Import packages
import express from "express";
import "dotenv/config";

// Import document routes
import documentRoutes from "./routes/documentRoutes.js";

// Create Express application
const app = express();

// JSON middleware
app.use(express.json());

// Register document routes
app.use("/api/documents", documentRoutes);

// Start server on port 5000
app.listen(5000, () => {
    console.log("Server running on port 5000");
});