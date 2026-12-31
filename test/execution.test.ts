import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { executeCodeService } from "../src/services/execution.service.js";

import "dotenv/config";

const API_KEY = process.env.EXECUTION_ENGINE_API_KEY;

if (!API_KEY) {
    throw new Error("EXECUTION_ENGINE_API_KEY is not configured for tests.");
}

describe("Docker Code Execution Engine", () => {

    it("1. should return 200 when service is running", async () => {
        const response = await request(app).get("/health");

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("ok");
    });

    it("2. should execute a basic C++ program", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "cpp",
                code: '#include <iostream>\nint main() { std::cout << "Hello World"; return 0; }'
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("success");
        expect(response.body.stdout.trim()).toBe("Hello World");
        expect(response.body.exitCode).toBe(0);
    });

    it("3. should correctly handle stdin", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "cpp",
                code: `
                    #include <iostream>
                    int main() {
                        int a, b;
                        std::cin >> a >> b;
                        std::cout << a + b;
                    }
                `,
                stdin: "10 20"
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("success");
        expect(response.body.stdout.trim()).toBe("30");
    });

    it("4. should return compilation errors", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "cpp",
                code: "int main() { this is invalid code; }"
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("compilation_error");
        expect(response.body.stderr).not.toBe("");
        expect(response.body.exitCode).not.toBe(0);
    });

    it("5. should detect runtime errors", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "cpp",
                code: `
                    int main() {
                        return 1;
                    }
                `
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("runtime_error");
        expect(response.body.exitCode).not.toBe(0);
    });

    it("6. should terminate programs exceeding execution timeout", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "cpp",
                code: `
                    int main() {
                        while (true) {}
                    }
                `
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("timeout");
    });

    it("7. should execute programs with empty stdin", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "cpp",
                code: `
                    #include <iostream>
                    int main() {
                        std::cout << "No input required";
                        return 0;
                    }
                `,
                stdin: ""
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("success");
        expect(response.body.stdout.trim()).toBe("No input required");
    });

    it("8. should execute a larger C++ BST program", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "cpp",
                code: `
                #include <iostream>
                using namespace std;

                struct Node {
                    int data;
                    Node* left;
                    Node* right;

                    Node(int value) {
                        data = value;
                        left = nullptr;
                        right = nullptr;
                    }
                };

                Node* insert(Node* root, int value) {
                    if (root == nullptr) {
                        return new Node(value);
                    }

                    if (value < root->data) {
                        root->left = insert(root->left, value);
                    } else {
                        root->right = insert(root->right, value);
                    }

                    return root;
                }

                void inorder(Node* root) {
                    if (root == nullptr) return;

                    inorder(root->left);
                    cout << root->data << " ";
                    inorder(root->right);
                }

                int main() {
                    Node* root = nullptr;

                    int values[] = {50, 30, 70, 20, 40, 60, 80};

                    for (int value : values) {
                        root = insert(root, value);
                    }

                    inorder(root);

                    return 0;
                }
            `
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("success");
        expect(response.body.stdout.trim()).toBe("20 30 40 50 60 70 80");
        expect(response.body.exitCode).toBe(0);
    });

    it("9. should enforce stdout output limit", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "cpp",
                code: `
                    #include <iostream>
                    #include <string>
                    int main() {
                        std::cout << std::string(2 * 1024 * 1024, 'A');
                        return 0;
                    }
                `
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("output_limit_exceeded");
        expect(Buffer.byteLength(response.body.stdout, "utf8"))
            .toBeLessThanOrEqual(1024 * 1024);
    });

    it("10. should enforce stderr output limit", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "cpp",
                code: `
                    #include <iostream>
                    #include <string>
                    int main() {
                        std::cerr << std::string(2 * 1024 * 1024, 'E');
                        return 0;
                    }
                `
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("output_limit_exceeded");
        expect(Buffer.byteLength(response.body.stderr, "utf8"))
            .toBeLessThanOrEqual(1024 * 1024);
    });

});

it("11. should return compilation timeout when compilation exceeds the configured timeout", async () => {
    const result = await executeCodeService(
        {
            language: "cpp",
            code: '#include <iostream>\nint main() { std::cout << "Hello"; }'
        },
        10
    );

    expect(result.status).toBe("compilation_timeout");
});
