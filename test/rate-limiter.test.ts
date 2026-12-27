import { describe, it, expect, vi, afterEach } from "vitest";
import { isRequestAllowed, cleanupStaleBuckets } from "../src/services/rate-limiter.service.js";

describe("Token Bucket Rate Limiter", () => {

    afterEach(() => {
        vi.useRealTimers();
    });

    it("should allow the initial 5 requests", () => {
        const ip = "192.168.1.100";

        for (let i = 0; i < 5; i++) {
            expect(isRequestAllowed(ip)).toBe(true);
        }

        expect(isRequestAllowed(ip)).toBe(false);
    });

    it("should maintain separate buckets for different IPs", () => {
        const ip1 = "192.168.1.101";
        const ip2 = "192.168.1.102";

        for (let i = 0; i < 5; i++) {
            isRequestAllowed(ip1);
        }

        expect(isRequestAllowed(ip1)).toBe(false);
        expect(isRequestAllowed(ip2)).toBe(true);
    });

    it("should refill one token after one second", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-12-27T12:00:00Z"));

        const ip = "192.168.1.103";

        for (let i = 0; i < 5; i++) {
            isRequestAllowed(ip);
        }

        expect(isRequestAllowed(ip)).toBe(false);

        vi.advanceTimersByTime(1000);

        expect(isRequestAllowed(ip)).toBe(true);
        expect(isRequestAllowed(ip)).toBe(false);
    });

    it("should remove buckets inactive for more than 10 minutes", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-12-27T12:00:00Z"));

        const ip = "192.168.1.104";

        expect(isRequestAllowed(ip)).toBe(true);

        vi.advanceTimersByTime(11 * 60 * 1000);

        cleanupStaleBuckets();

        expect(isRequestAllowed(ip)).toBe(true);
    });

});