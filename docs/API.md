
# API Reference

<br>

The execution engine accepts source code over HTTP, runs it in an isolated Docker container and returns the result.

**Base URL (local):** `http://localhost:3000`

| Method | Path | Purpose | Authentication | Rate limited |
|---|---|---|---|---|
| `GET` | `/health` | Check that the server is running | No | No |
| `POST` | `/api/execute` | Execute source code | API key required | Yes |

<br>

## Authentication

`POST /api/execute` requires an API key supplied through the `x-api-key` request header.

The expected API key is configured using the `API_KEY` environment variable.

**Example:**

```bash
export API_KEY="your-secret-api-key"
```

On Windows PowerShell:

```powershell
$env:API_KEY = "your-secret-api-key"
```

Include the key in every execution request:

```bash
-H "x-api-key: YOUR_API_KEY"
```

Requests with a missing or invalid API key are rejected with HTTP `401 Unauthorized` before reaching the rate limiter or execution controller.

<br>

## GET /health

```bash
curl -i http://localhost:3000/health
```

`200 OK`

```json
{
  "status": "ok",
  "message": "Docker Execution Engine is running"
}
```

<br>

## POST /api/execute

Send a JSON body with `Content-Type: application/json` and a valid API key in the `x-api-key` header.

### Request fields

| Field | Type | Required | Description |
|---|---|---|---|
| `language` | string | Yes | One of the supported values below |
| `code` | string | Yes | Source code. Must not be empty. Maximum 100 KB |
| `stdin` | string | No | Text passed to the program's standard input |

<br>

| `language` | Runtime or compiler | Compiled |
|---|---|---|
| `cpp` | GCC 13 (g++) | Yes |
| `c` | GCC 13 (gcc) | Yes |
| `java` | OpenJDK 21 | Yes |
| `python` | CPython 3.13 | No |
| `javascript` | Node.js 24 (no browser APIs) | No |

<br>

Java class and file naming requirements: The source file must be named `Main.java`, and the public class must be named `Main`. The engine compiles it using `javac Main.java` and executes it using `java Main` (OpenJDK 21).

### Example

```bash
curl -i -X POST http://localhost:3000/api/execute \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d '{"language":"python","code":"print(input())","stdin":"hello"}'
```

<br>

### Response fields

| Field | Description |
|---|---|
| `status` | Outcome of the execution |
| `stdout` | Captured standard output |
| `stderr` | Captured standard error |
| `exitCode` | Exit code returned by the executed process |
| `executionTime` | Execution duration in milliseconds |

<br>

Response shape:

```json
{
  "status": "<status>",
  "stdout": "<captured output>",
  "stderr": "<captured errors>",
  "exitCode": "<exit code>",
  "executionTime": "<time in milliseconds>"
}
```

<br>

### Execution statuses

| `status` | Meaning |
|---|---|
| `success` | The program ran successfully |
| `compilation_error` | Compilation failed (C, C++ and Java) |
| `runtime_error` | The program failed while running |
| `timeout` | Execution exceeded 5 seconds |
| `compilation_timeout` | Compilation exceeded 10 seconds |
| `output_limit_exceeded` | Output exceeded the 1 MB limit |

<br>

Python and JavaScript do not have a separate compilation step. Their syntax errors are reported through the runtime process because Python and Node.js execute the source directly.

<br>

## Errors before execution

These are separate from the execution statuses above. Do not assume they share the execution response structure.

<br>

| Condition | HTTP status | Response body |
|---|---|---|
| Missing or invalid API key | 401 | Authentication error response |
| Unsupported language, empty code, code over 100 KB, or non-string `stdin` | 400 | `{"error":"<specified_error>"}` |
| Malformed JSON | 400 (Express default) | Express default error response; no custom error middleware |
| JSON body over 110 KB | 413 (Express default) | Express default error response; no custom error middleware |
| Client IP unavailable | 400 | `{"status":"error","message":"Unable to identify client IP."}` |
| Rate limit exceeded | 429 | `{"status":"error","message":"Too many requests. Please try again later."}` |
| Docker failure | 500 | `{"error":"Internal server error"}` |

<br>

## Limits

<br>

| Limit | Value |
|---|---|
| Source code | 100 KB |
| Entire JSON request body | 110 KB |
| Compilation time | 10 seconds |
| Execution time | 5 seconds |
| Compilation stdout and stderr | 1 MB each |
| Execution stdout and stderr | 1 MB each |
| Memory per container | 512 MB |
| CPU per container | 1 CPU |
| Processes per container (PID limit) | 64 |
| `/workspace` (tmpfs) | 128 MB |
| `/tmp` (tmpfs) | 64 MB |

<br>

The 110 KB body limit covers `code`, `stdin`, field names and JSON escaping. A request can therefore exceed it even when `code` is under 100 KB.

Programs have no network access.

Containers also run with:
- Non-root UID/GID 1000.
- All Linux capabilities dropped.
- `no-new-privileges` enabled.
- Read-only root filesystem.
- Temporary writable `/workspace` and `/tmp` filesystems.

<br>

## Rate limiting

`POST /api/execute` uses an in-memory token bucket for each client IP.

- Each IP starts with 5 tokens, which is also the maximum capacity.
- Each request costs 1 token.
- Tokens refill at 1 per second.
- A request with fewer than 1 token receives HTTP `429`.
- Buckets are removed after more than 10 minutes of inactivity.
- Stale buckets are checked every 60 seconds.
- Buckets reset when the server restarts.
- Buckets are not shared between separate server processes.

<br>

The rate limiter is applied to the execution route, not the health endpoint.

Express `trust proxy` is not enabled. Behind a reverse proxy, clients may therefore share the proxy's IP and consequently share one rate-limit bucket.

**Invalid requests also consume tokens** because the rate-limiter middleware runs before the execution controller validates the request. However, requests with missing or invalid API keys are rejected before reaching the rate limiter and do not consume tokens.

<br>

## Middleware execution order

The `/api/execute` route processes requests in the following order:

1. **API-key authentication:** Checks the `x-api-key` header. Invalid or missing keys receive HTTP `401`.
2. **Rate limiter:** Checks the client's IP bucket. Requests without available tokens receive HTTP `429`.
3. **Execution controller:** Validates the request body and passes valid requests to the execution service.
4. **Execution service:** Runs the source code inside an isolated Docker container.
