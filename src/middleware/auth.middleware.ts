import type { Request, Response, NextFunction } from "express";
import { timingSafeEqual } from "node:crypto";

const authenticateRequest = (
    req: Request,
    res: Response,
    next: NextFunction
): void => {

    const expectedApiKey = process.env.EXECUTION_ENGINE_API_KEY;
    const providedApiKey = req.header("x-api-key");

    if (!expectedApiKey || !providedApiKey) {
        res.status(401).json({
            status: "error",
            message: "Unauthorized"
        });
        return;
    }

    const expectedBuffer = Buffer.from(expectedApiKey);
    const providedBuffer = Buffer.from(providedApiKey);

    if (
        expectedBuffer.length !== providedBuffer.length ||
        !timingSafeEqual(expectedBuffer, providedBuffer)
    ) {
        res.status(401).json({
            status: "error",
            message: "Unauthorized"
        });
        return;
    }

    next();
};

export default authenticateRequest;
