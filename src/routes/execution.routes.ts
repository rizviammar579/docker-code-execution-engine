import { Router } from "express";
import { executeCodeController } from "../controllers/execution.controller.js";
import authenticateRequest from "../middleware/auth.middleware.js";

const router = Router();

router.post("/execute", authenticateRequest, executeCodeController);

export default router;

