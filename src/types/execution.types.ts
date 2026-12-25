export type SupportedLanguage = "cpp";

export type ExecutionStatus =
    | "success"
    | "compilation_error"
    | "runtime_error"
    | "timeout"
    | "output_limit_exceeded";

export interface ExecutionRequest {
    language: SupportedLanguage,
    code: string,
    stdin?: string
}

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

