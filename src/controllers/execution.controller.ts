import type { Request, Response } from "express";
import { executeCodeService } from "../services/execution.service.js";
import { languages } from "../config/languages.config.js";
import type { SupportedLanguage } from "../types/execution.types.js";

export const executeCodeController = async (req: Request, res: Response) => {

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

    if (typeof language !== "string" ||
        !(language in languages)
    ) {
        return res.status(400).json({
            error: "Unsupported language or no language specified"
        });
    }

    if (typeof code !== "string" || code.trim() === "") {
        return res.status(400).json({
            error: "Code must be a non-empty string"
        });
    }

    if(Buffer.byteLength(code, "utf8") > 100 * 1024) {
        return res.status(400).json({
            error: "Code size exceeds the maximum limit of 100KB"
        });
    }


    if (stdin !== undefined && typeof stdin !== "string") {
        return res.status(400).json({
            error: "Stdin must be a string"
        });
    }

    const supportedLanguage = language as SupportedLanguage;

    try {
        const result = await executeCodeService({
            language: supportedLanguage,
            code,
            ...(stdin !== undefined ? { stdin } : {})
        });

        return res.status(200).json(result);

    } catch (error) {

        console.error("Code execution failed:", error);

        return res.status(500).json({
            error: "Internal server error"
        });
    }
};