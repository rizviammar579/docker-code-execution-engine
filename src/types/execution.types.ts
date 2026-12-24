export type SupportedLanguage = "cpp";

export interface ExecutionRequest {
    language: SupportedLanguage,
    code: string,
    stdin?: string
}

export type ExecutionStatus =
    | "success"
    | "compilation_error"
    | "runtime_error"
    | "timeout";

export interface ExecutionResponse {
    status: ExecutionStatus,
    stdout: string,
    stderr: string,
    exitCode: number | null,
    executionTime: number
}

export interface CompilationResult {
    stdout: string;
    stderr: string;
    exitCode: number | null;
}

