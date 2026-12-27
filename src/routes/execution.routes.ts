import { Router } from "express";
import { executeCodeController } from "../controllers/execution.controller.js";
import { rateLimiter } from "../middleware/rate-limiter.middleware.js";

const router = Router();

router.post("/execute", rateLimiter, executeCodeController);

export default router;

