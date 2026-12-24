import { Router } from "express";
import { executeCodeController } from "../controllers/execution.controller.js";

const router = Router();

router.post("/execute", executeCodeController);

export default router;

