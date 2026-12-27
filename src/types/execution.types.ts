export type SupportedLanguage =
    | "cpp"
    | "c"
    | "python"
    | "java"
    | "javascript";

export type ExecutionStatus =
    | "success"
    | "compilation_error"
    | "runtime_error"
    | "timeout"
    | "compilation_timeout"
    | "output_limit_exceeded";

export type CompilationStatus = "success" | "compilation_error" | "compilation_timeout" | "output_limit_exceeded";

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
    status: CompilationStatus;
    stdout: string;
    stderr: string;
    exitCode: number | null;
}

