import { describe, it, expect } from "vitest";
import express from "express";
import request from "supertest";
import { rateLimiter } from "../src/middleware/rate-limiter.middleware.js";

const createTestApp = () => {
    const app = express();

    // Allow test requests to provide distinct client IPs.
    app.set("trust proxy", true);

    app.use(rateLimiter);

    app.get("/", (_req, res) => {
        res.status(200).json({ message: "Request allowed" });
    });

    return app;
};

describe("Rate Limiter Middleware", () => {
    it("should allow requests within the token limit", async () => {
        const app = createTestApp();

        for (let i = 0; i < 5; i++) {
            const response = await request(app)
                .get("/")
                .set("X-Forwarded-For", "203.0.113.10");

            expect(response.status).toBe(200);
        }
    });

    it("should reject requests when tokens are exhausted", async () => {
        const app = createTestApp();
        const ip = "203.0.113.11";

        for (let i = 0; i < 5; i++) {
            await request(app)
                .get("/")
                .set("X-Forwarded-For", ip);
        }

        const response = await request(app)
            .get("/")
            .set("X-Forwarded-For", ip);

        expect(response.status).toBe(429);
        expect(response.body.message).toBe(
            "Too many requests. Please try again later."
        );
    });

    it("should maintain separate limits for different IPs", async () => {
        const app = createTestApp();

        const ip1 = "203.0.113.12";
        const ip2 = "203.0.113.13";

        for (let i = 0; i < 5; i++) {
            await request(app).get("/").set("X-Forwarded-For", ip1);
        }

        const rejectedResponse = await request(app)
            .get("/")
            .set("X-Forwarded-For", ip1);

        const allowedResponse = await request(app)
            .get("/")
            .set("X-Forwarded-For", ip2);

        expect(rejectedResponse.status).toBe(429);
        expect(allowedResponse.status).toBe(200);
    });
});