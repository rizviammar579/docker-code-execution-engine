import type { SupportedLanguage } from "../types/execution.types.js";

export interface LanguageConfig {
    image: string;
    filename: string;
    compileCommand?: string[];
    runCommand: string[];
}

export const languages: Record<SupportedLanguage, LanguageConfig> = {
    cpp: {
        image: "cpp-execution-env:1.0",
        filename: "main.cpp",
        compileCommand: ["g++", "main.cpp", "-o", "main"],
        runCommand: ["./main"]
    },

    c: {
        image: "c-execution-env:1.0",
        filename: "main.c",
        compileCommand: ["gcc", "main.c", "-o", "main"],
        runCommand: ["./main"]
    },

    python: {
        image: "python-execution-env:1.0",
        filename: "main.py",
        runCommand: ["python3", "main.py"]
    },

    java: {
        image: "java-execution-env:1.0",
        filename: "Main.java",
        compileCommand: ["javac", "Main.java"],
        runCommand: ["java", "Main"]
    },

    javascript: {
        image: "javascript-execution-env:1.0",
        filename: "main.js",
        runCommand: ["node", "main.js"]
    }
};