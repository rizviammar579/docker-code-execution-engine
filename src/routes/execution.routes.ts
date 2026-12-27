import { Router } from "express";
import { executeCodeController } from "../controllers/execution.controller.js";
import { rateLimiter } from "../middleware/rate-limiter.middleware.js";
import authenticateRequest from "../middleware/auth.middleware.js";

const router = Router();

router.post("/execute", authenticateRequest, rateLimiter, executeCodeController);

export default router;

