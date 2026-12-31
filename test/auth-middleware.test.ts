import { describe, it, expect, beforeEach, afterEach } from "vitest";
import express from "express";
import request from "supertest";
import authenticateRequest from "../src/middleware/auth.middleware.js";

describe("Authentication Middleware", () => {

    const app = express();

    beforeEach(() => {
        process.env.EXECUTION_ENGINE_API_KEY = "test-secret-key";
    });

    afterEach(() => {
        delete process.env.EXECUTION_ENGINE_API_KEY;
    });

    app.get("/protected", authenticateRequest, (_req, res) => {
        res.status(200).json({
            status: "success"
        });
    });

    it("should reject requests without an API key", async () => {
        const response = await request(app).get("/protected");

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Unauthorized");
    });

    it("should reject requests with an incorrect API key", async () => {
        const response = await request(app)
            .get("/protected")
            .set("x-api-key", "wrong-secret-key");

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Unauthorized");
    });

    it("should allow requests with the correct API key", async () => {
        const response = await request(app)
            .get("/protected")
            .set("x-api-key", "test-secret-key");

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("success");
    });
});