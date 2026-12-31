import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

import "dotenv/config";

const API_KEY = process.env.EXECUTION_ENGINE_API_KEY;

if (!API_KEY) {
    throw new Error("EXECUTION_ENGINE_API_KEY is not configured for tests.");
}


describe("Multi-language execution tests", () => {

    it("should execute C++ code", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "cpp",
                code: `
                    #include <iostream>
                    #include <vector>
                    #include <algorithm>
                    using namespace std;

                    int main() {
                        vector<int> nums = {5, 2, 8, 1, 3};
                        sort(nums.begin(), nums.end());

                        for (int n : nums) cout << n << " ";

                        return 0;
                    }
                `
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("success");
        expect(response.body.stdout.trim()).toBe("1 2 3 5 8");
    });

    it("should execute C code", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "c",
                code: `
                    #include <stdio.h>

                    int sum(int arr[], int n) {
                        int total = 0;

                        for (int i = 0; i < n; i++) {
                            total += arr[i];
                        }

                        return total;
                    }

                    int main() {
                        int arr[] = {10, 20, 30, 40};

                        printf("Sum: %d\\n", sum(arr, 4));

                        return 0;
                    }
                `
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("success");
        expect(response.body.stdout.trim()).toBe("Sum: 100");
    });

    it("should execute Python code", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "python",
                code: `
def count_words(words):
    result = {}

    for word in words:
        result[word] = result.get(word, 0) + 1

    return result

words = ['apple', 'banana', 'apple', 'orange', 'banana', 'apple']

print(count_words(words))
                `
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("success");
        expect(response.body.stdout.trim()).toBe(
            "{'apple': 3, 'banana': 2, 'orange': 1}"
        );
    });

    it("should execute Java code", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "java",
                code: `
                    class Student {
                        String name;
                        int marks;

                        Student(String name, int marks) {
                            this.name = name;
                            this.marks = marks;
                        }

                        void display() {
                            System.out.println(name + ": " + marks);
                        }
                    }

                    public class Main {
                        public static void main(String[] args) {
                            Student s = new Student("Student", 95);
                            s.display();
                        }
                    }
                `
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("success");
        expect(response.body.stdout.trim()).toBe("Student: 95");
    });

    it("should execute JavaScript code", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "javascript",
                code: `
                    const nums = [1, 2, 3, 4, 5, 6];

                    const result = nums
                        .filter(n => n % 2 === 0)
                        .map(n => n * n);

                    console.log(result.join(" "));
                `
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("success");
        expect(response.body.stdout.trim()).toBe("4 16 36");
    });

    it("should handle stdin in C++", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "cpp",
                code: `
                #include <iostream>
                using namespace std;

                int main() {
                    int a, b;
                    cin >> a >> b;
                    cout << a + b;
                    return 0;
                }
            `,
                stdin: "10 20"
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("success");
        expect(response.body.stdout.trim()).toBe("30");
    });

    it("should handle stdin in C", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "c",
                code: `
                #include <stdio.h>

                int main() {
                    int a, b;
                    scanf("%d %d", &a, &b);
                    printf("%d", a + b);
                    return 0;
                }
            `,
                stdin: "10 20"
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("success");
        expect(response.body.stdout.trim()).toBe("30");
    });

    it("should handle stdin in Python", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "python",
                code: `a, b = map(int, input().split())
print(a + b)`,
                stdin: "10 20"
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("success");
        expect(response.body.stdout.trim()).toBe("30");
    });

    it("should handle stdin in Java", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "java",
                code: `
                import java.util.Scanner;

                public class Main {
                    public static void main(String[] args) {
                        Scanner scanner = new Scanner(System.in);
                        int a = scanner.nextInt();
                        int b = scanner.nextInt();
                        System.out.println(a + b);
                    }
                }
            `,
                stdin: "10 20"
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("success");
        expect(response.body.stdout.trim()).toBe("30");
    });

    it("should handle stdin in JavaScript", async () => {
        const response = await request(app)
            .post("/api/execute")
            .set("x-api-key", API_KEY)
            .send({
                language: "javascript",
                code: `
                let input = "";
                process.stdin.on("data", chunk => input += chunk);
                process.stdin.on("end", () => {
                    const [a, b] = input.trim().split(/\\s+/).map(Number);
                    console.log(a + b);
                });
            `,
                stdin: "10 20"
            });

        expect(response.status).toBe(200);
        expect(response.body.status).toBe("success");
        expect(response.body.stdout.trim()).toBe("30");
    });

});


