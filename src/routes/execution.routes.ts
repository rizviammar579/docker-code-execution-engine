import { Router } from "express";
import { executeCode } from "../controllers/execution.controller.js";

const router = Router();

router.post("/execute", executeCode);

export default router;

