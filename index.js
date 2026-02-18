import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import agentRoutes from "./routes/agentRoutes.js";

dotenv.config();

const app = express();
app.use(cors({
  origin: "https://jolly-gumdrop-8c4ec4.netlify.app",
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true
}));

app.use(express.json());

// MongoDB connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

// Routes
app.use("/api", agentRoutes);

// Test route
app.get("/", (req, res) => res.send("AI Todo Backend Running 🚀"));

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));