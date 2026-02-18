import express from "express";
import { handleTodoAgent } from "../controllers/agentController.js";

const router = express.Router();

router.post("/agent", handleTodoAgent);

export default router;