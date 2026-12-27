import type { Request, Response, NextFunction } from "express";
import { isRequestAllowed } from "../services/rate-limiter.service.js";

export const rateLimiter = (
    req: Request,
    res: Response,
    next: NextFunction
): void => {

    const ip = req.ip;

    if (!ip) {
        res.status(400).json({
            status: "error",
            message: "Unable to identify client IP."
        });
        return;
    }

    const allowed = isRequestAllowed(ip);

    if (!allowed) {
        res.status(429).json({
            status: "error",
            message: "Too many requests. Please try again later."
        });

        return;
    }

    next();

}