import type { Request, Response } from "express";

export const executeCode = (req: Request, res: Response) => {

    const body: unknown = req.body;

    if (
        typeof body !== "object" ||
        body === null ||
        Array.isArray(body)
    ) {
        return res.status(400).json({
            error: "Invalid request body"
        });
    }

    const { language, code, stdin } = body as Record<string, unknown>;

    if (language !== "cpp") {
        return res.status(400).json({
            error: "Unsupported language"
        });
    }

    if (typeof code !== "string" || code.trim() === "") {
        return res.status(400).json({
            error: "Code must be a non-empty string"
        });
    }

    if (stdin !== undefined && typeof stdin !== "string") {
        return res.status(400).json({
            error: "Stdin must be a string"
        });
    }

    return res.status(501).json({
        message: "Execution service not implemented yet"
    });
};