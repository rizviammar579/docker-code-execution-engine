import docker from "../config/docker.js";
import type { Container } from "dockerode";
import tar from "tar-stream";
import { Writable } from "node:stream";
import { performance } from "node:perf_hooks";
import type { ExecutionRequest, ExecutionResponse, CompilationResult, SupportedLanguage } from "../types/execution.types.js";
import { languages } from "../config/languages.config.js";


const EXECUTION_TIMEOUT = 5000; // 5 seconds
const COMPILATION_TIMEOUT = 10000; // 10 seconds
const MAX_OUTPUT_SIZE = 1024 * 1024; // 1MB
const MAX_COMPILATION_OUTPUT_SIZE = 1024 * 1024; // 1MB

const createExecutionContainer = async (language: SupportedLanguage): Promise<Container> => {

    const container: Container = await docker.createContainer({
        Image: languages[language].image,
        Cmd: ["sleep", "infinity"],
        WorkingDir: "/workspace",
        HostConfig: {
            Memory: 512 * 1024 * 1024, // 512MB
            PidsLimit: 64,
            NanoCpus: 1_000_000_000, // 1 CPU
            NetworkMode: "none",
            CapDrop: ["ALL"],
            SecurityOpt: ["no-new-privileges:true"],
            ReadonlyRootfs: true,
            Tmpfs: {
                "/workspace": "rw,exec,nosuid,size=128m,uid=1000,gid=1000",
                "/tmp": "rw,nosuid,size=64m,uid=1000,gid=1000"
            }
        }
    });

    try {

        await container.start();
        return container;

    } catch (error) {
        await container.remove({ force: true }).catch(() => undefined);
        throw error;
    }
}

const killContainer = async (container: Container): Promise<void> => {
    try {
        await container.kill();
    } catch (error) {
        const dockerError = error as { statusCode?: number };

        if (dockerError.statusCode === 409) {
            return;
        }

        throw error;
    }
}


const createCodeArchive = (code: string, filename: string): Promise<Buffer> => {

    return new Promise((resolve, reject) => {

        const pack = tar.pack();
        const chunks: Buffer[] = [];

        pack.on("data", (chunk: unknown) => {
            if (!Buffer.isBuffer(chunk)) {
                reject(new Error("Invalid archive chunk"));
                return;
            }

            chunks.push(chunk);
        });

        pack.on("end", () => {
            resolve(Buffer.concat(chunks));
        });

        pack.on("error", reject);

        pack.entry(
            {
                name: filename,
                size: Buffer.byteLength(code)
            },
            code
        );

        pack.finalize();
    });
};

const transferCodeToContainer = async (container: Container, code: string, filename: string): Promise<void> => {

    const archive = await createCodeArchive(code, filename);

    const exec = await container.exec({
        Cmd: ["tar", "-xf", "-", "-C", "/workspace"],
        AttachStdin: true,
        AttachStdout: true,
        AttachStderr: true,
    });

    const stream = await exec.start({
        hijack: true,
        stdin: true
    });

    let stderrData = "";

    const stdout = new Writable({
        write(chunk, encoding, callback) {
            callback();
        }
    });

    const stderr = new Writable({
        write(chunk, encoding, callback) {
            stderrData += chunk.toString();
            callback();
        }
    });

    const writableError = new Promise<never>((_, reject) => {
        stdout.on("error", reject);
        stderr.on("error", reject);
    });

    const streamEnd = waitForStreamEnd(stream);

    docker.modem.demuxStream(stream, stdout, stderr);

    stream.end(archive);

    await Promise.race([
        streamEnd,
        writableError
    ]);

    const result = await exec.inspect();

    if (result.ExitCode !== 0) {
        throw new Error(
            `Code archive extraction failed: ${stderrData}`
        );
    }

};


const waitForStreamEnd = (stream: NodeJS.ReadableStream): Promise<void> => {
    return new Promise((resolve, reject) => {

        const cleanup = () => {
            stream.removeListener("end", onEnd);
            stream.removeListener("error", onError);
            stream.removeListener("close", onClose);
        };

        const onEnd = () => {
            cleanup();
            resolve();
        }

        const onError = (error: Error) => {
            cleanup();
            reject(error);
        }

        const onClose = () => {
            cleanup();
            reject(new Error("Docker stream closed before ending"));
        }

        stream.on("end", onEnd);
        stream.on("error", onError);
        stream.on("close", onClose);

    });
};


const waitForStreamCleanup = async (streamEnd: Promise<void>): Promise<void> => {

    await Promise.race([
        streamEnd.catch(() => undefined), // Ignore errors from streamEnd
        new Promise<void>((resolve) => {
            setTimeout(resolve, 2000);
        })
    ]);
}


const compileCode = async (container: Container, command: string[], compilationTimeoutMs = COMPILATION_TIMEOUT): Promise<CompilationResult> => {

    const exec = await container.exec({
        Cmd: command,
        AttachStdout: true,
        AttachStderr: true,
        WorkingDir: "/workspace",
    });

    const stream = await exec.start({
        hijack: true,
        stdin: false
    });

    let stdoutChunks: Buffer[] = [];
    let stderrChunks: Buffer[] = [];

    let stdoutSize = 0;
    let stderrSize = 0;

    let outputLimitExceeded = false;

    let resolveOutputLimit!: () => void;

    const outputLimitPromise = new Promise<"output_limit_exceeded">((resolve) => {
        resolveOutputLimit = () => resolve("output_limit_exceeded");
    });



    const stdout = new Writable({
        write(chunk, encoding, callback) {

            const buffer = Buffer.from(chunk);
            const remainingSize = MAX_COMPILATION_OUTPUT_SIZE - stdoutSize;

            const accepted = buffer.subarray(
                0,
                Math.max(0, Math.min(buffer.length, remainingSize))
            );

            stdoutChunks.push(accepted);
            stdoutSize += accepted.length;

            if (buffer.length > remainingSize) {
                if (!outputLimitExceeded) {
                    outputLimitExceeded = true;
                    resolveOutputLimit();
                }
            }
            callback();
        }
    });

    const stderr = new Writable({
        write(chunk, encoding, callback) {

            const buffer = Buffer.from(chunk);
            const remaining = MAX_COMPILATION_OUTPUT_SIZE - stderrSize;

            const accepted = buffer.subarray(
                0,
                Math.max(0, Math.min(buffer.length, remaining))
            );

            stderrChunks.push(accepted);
            stderrSize += accepted.length;

            if (buffer.length > remaining) {
                if (!outputLimitExceeded) {
                    outputLimitExceeded = true;
                    resolveOutputLimit();
                }
            }

            callback();
        }
    });

    const streamEnd = waitForStreamEnd(stream);

    docker.modem.demuxStream(stream, stdout, stderr);


    let timeoutId: NodeJS.Timeout | undefined;

    const writableError = new Promise<never>((_, reject) => {
        stdout.on("error", reject);
        stderr.on("error", reject);
    });

    const compilationTimeoutPromise = new Promise<"compilation_timeout">((resolve) => {
        timeoutId = setTimeout(() => {
            resolve("compilation_timeout");
        }, compilationTimeoutMs);
    });

    let executionResult: "compiled_successfully" | "compilation_timeout" | "output_limit_exceeded";

    try {

        executionResult = await Promise.race([
            streamEnd.then(() => "compiled_successfully" as const),
            compilationTimeoutPromise,
            writableError,
            outputLimitPromise
        ]);

    } catch (error) {

        await killContainer(container).catch(() => undefined);
        throw error;

    } finally {

        if (timeoutId) {
            clearTimeout(timeoutId);
        }
    }


    if (executionResult === "compilation_timeout") {
        await killContainer(container).catch(() => undefined);
        await waitForStreamCleanup(streamEnd).catch(() => undefined); // Ensure the stream is fully consumed

        return {
            status: "compilation_timeout",
            stdout: Buffer.concat(stdoutChunks).toString("utf8"),
            stderr: Buffer.concat(stderrChunks).toString("utf8"),
            exitCode: null
        };
    }

    if (executionResult === "output_limit_exceeded") {
        await killContainer(container).catch(() => undefined);
        await waitForStreamCleanup(streamEnd).catch(() => undefined); // Ensure the stream is fully consumed

        return {
            status: "output_limit_exceeded",
            stdout: Buffer.concat(stdoutChunks).toString("utf8"),
            stderr: Buffer.concat(stderrChunks).toString("utf8"),
            exitCode: null
        };
    }

    const result = await exec.inspect();

    const exitCode = result.ExitCode;

    return {
        status: exitCode === 0 ? "success" : "compilation_error",
        stdout: Buffer.concat(stdoutChunks).toString("utf8"),
        stderr: Buffer.concat(stderrChunks).toString("utf8"),
        exitCode
    };

}

const runCode = async (container: Container, command: string[], stdin?: string): Promise<ExecutionResponse> => {

    const startTime = performance.now();

    const exec = await container.exec({
        Cmd: command,
        AttachStdout: true,
        AttachStderr: true,
        AttachStdin: stdin !== undefined,
        WorkingDir: "/workspace",
    });

    const stream = await exec.start({
        hijack: true,
        stdin: stdin !== undefined
    });

    if (stdin !== undefined) {
        stream.write(stdin);
        stream.end();
    }

    let stdoutChunks: Buffer[] = [];
    let stderrChunks: Buffer[] = [];

    let stdoutSize = 0;
    let stderrSize = 0;

    let outputLimitExceeded = false;

    let resolveOutputLimit!: () => void;

    const outputLimitPromise = new Promise<"output_limit_exceeded">((resolve) => {
        resolveOutputLimit = () => resolve("output_limit_exceeded");
    });



    const stdout = new Writable({
        write(chunk, encoding, callback) {

            const buffer = Buffer.from(chunk);
            const remainingSize = MAX_OUTPUT_SIZE - stdoutSize;

            const accepted = buffer.subarray(
                0,
                Math.max(0, Math.min(buffer.length, remainingSize))
            );

            stdoutChunks.push(accepted);
            stdoutSize += accepted.length;

            if (buffer.length > remainingSize) {
                if (!outputLimitExceeded) {
                    outputLimitExceeded = true;
                    resolveOutputLimit();
                }
            }
            callback();
        }
    });

    const stderr = new Writable({
        write(chunk, encoding, callback) {

            const buffer = Buffer.from(chunk);
            const remaining = MAX_OUTPUT_SIZE - stderrSize;

            const accepted = buffer.subarray(
                0,
                Math.max(0, Math.min(buffer.length, remaining))
            );

            stderrChunks.push(accepted);
            stderrSize += accepted.length;

            if (buffer.length > remaining) {
                if (!outputLimitExceeded) {
                    outputLimitExceeded = true;
                    resolveOutputLimit();
                }
            }

            callback();
        }
    });

    const streamEnd = waitForStreamEnd(stream);

    docker.modem.demuxStream(stream, stdout, stderr);


    let timeoutId: NodeJS.Timeout | undefined;

    const timeoutPromise = new Promise<"timeout">((resolve) => {
        timeoutId = setTimeout(() => {
            resolve("timeout");
        }, EXECUTION_TIMEOUT);
    });

    const writableError = new Promise<never>((_, reject) => {
        stdout.on("error", reject);
        stderr.on("error", reject);
    });

    let executionResult: "completed" | "timeout" | "output_limit_exceeded";

    try {

        executionResult = await Promise.race([
            streamEnd.then(() => "completed" as const),
            timeoutPromise,
            outputLimitPromise,
            writableError
        ]);

    } catch (error) {

        await killContainer(container).catch(() => undefined);
        throw error;

    } finally {

        if (timeoutId) {
            clearTimeout(timeoutId);
        }

    }

    if (executionResult === "output_limit_exceeded") {
        await killContainer(container).catch(() => undefined);
        await waitForStreamCleanup(streamEnd).catch(() => undefined); // Ensure the stream is fully consumed

        return {
            status: "output_limit_exceeded",
            stdout: Buffer.concat(stdoutChunks).toString("utf8"),
            stderr: Buffer.concat(stderrChunks).toString("utf8"),
            exitCode: null,
            executionTime: performance.now() - startTime
        };
    }

    if (executionResult === "timeout") {
        await killContainer(container).catch(() => undefined);
        await waitForStreamCleanup(streamEnd).catch(() => undefined); // Ensure the stream is fully consumed

        return {
            status: "timeout",
            stdout: Buffer.concat(stdoutChunks).toString("utf8"),
            stderr: Buffer.concat(stderrChunks).toString("utf8"),
            exitCode: null,
            executionTime: performance.now() - startTime
        };
    }


    const result = await exec.inspect();

    const exitCode = result.ExitCode;

    const executionTime = performance.now() - startTime;

    return {
        status: exitCode === 0 ? "success" : "runtime_error",
        stdout: Buffer.concat(stdoutChunks).toString("utf8"),
        stderr: Buffer.concat(stderrChunks).toString("utf8"),
        exitCode,
        executionTime
    };

}


// main function to execute code

export const executeCodeService = async (request: ExecutionRequest, compilationTimeoutMs = COMPILATION_TIMEOUT): Promise<ExecutionResponse> => {

    const startTime = performance.now();

    let container: Container | undefined;

    let executionFailed = false;

    try {

        container = await createExecutionContainer(request.language);

        await transferCodeToContainer(container, request.code, languages[request.language].filename);

        const compileCommand = languages[request.language].compileCommand;

        if (compileCommand) {

            const compilationResult = await compileCode(container, compileCommand, compilationTimeoutMs);

            if (compilationResult.status !== "success") {
                return {
                    status: compilationResult.status,
                    stdout: compilationResult.stdout,
                    stderr: compilationResult.stderr,
                    exitCode: compilationResult.exitCode,
                    executionTime: performance.now() - startTime
                };
            }

        }

        return await runCode(container, languages[request.language].runCommand, request.stdin);

    } catch (error) {
        executionFailed = true;
        throw error;
    } finally {
        if (container) {

            try {
                await container.remove({ force: true });
            } catch (cleanupError) {
                if (!executionFailed) {
                    throw cleanupError;
                }
            }

        }
    }
}

