
<div align="center">

# Docker Code Execution Engine

<br>

**Run C++, C, Python, Java and JavaScript in isolated, resource-limited Docker containers through one HTTP API.**

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)

<br>

[Features](#features) • [Architecture](#architecture) • [Quick Start](#quick-start) • [API](#api) • [Security](#security-and-isolation) • [Testing](#testing)

</div>


## Overview

The engine accepts source code over HTTP, executes it inside a Docker container and returns the output. Each run is restricted in memory, CPU, processes, time, network access and permissions.

It is built for **single-user** use and runs as a single server process.

<br>

## Features

<br>

| | Feature | Description |
|---|---|---|
| 🌐 | **Five languages** | C++, C, Python, Java and JavaScript |
| ♻️ | **Shared pipeline** | One execution service driven by language configuration |
| 🔒 | **Container isolation** | Non-root, no network, read-only root filesystem |
| 🔑 | **API-key authentication** | Protects the execution endpoint using a shared API key |
| ⏱️ | **Time limits** | Separate compilation and execution timeouts |
| 📏 | **Size limits** | Caps on source code, request body and output |
| ⌨️ | **Stdin** | Optional program input |
| 🪣 | **Rate limiting** | Per-IP token bucket |
| 🧪 | **Automated tests** | Vitest and Supertest |

<br>

## Technology Stack

<br>

| Area | Technology |
|---|---|
| Runtime and language | Node.js, TypeScript |
| HTTP API | Express.js |
| Containers | Docker, Dockerode |
| Source transfer | tar-stream |
| Testing | Vitest, Supertest |

<br>

## Supported Languages

<br>

| Language | `language` value | Version | Source file | Compile | Execute |
|---|---|---|---|---|---|
| C++ | `cpp` | GCC 13 | `main.cpp` | `g++ main.cpp -o main` | `./main` |
| C | `c` | GCC 13 | `main.c` | `gcc main.c -o main` | `./main` |
| Python | `python` | CPython 3.13 | `main.py` | Not required | `python3 main.py` |
| Java | `java` | OpenJDK 21 | `Main.java` | `javac Main.java` | `java Main` |
| JavaScript | `javascript` | Node.js 24 | `main.js` | Not required | `node main.js` |

<br>

> Java source runs as `Main`, so the entry point class must be named `Main`. JavaScript runs on Node.js, so browser APIs are unavailable.

<br>

Each language has its own image:

`cpp-execution-env:1.0` · `c-execution-env:1.0` · `python-execution-env:1.0` · `java-execution-env:1.0` · `javascript-execution-env:1.0`

<br>

## Architecture

<br>
<br>

```mermaid
flowchart LR
    Client(["👤 Client"]) --> Routes["Routes"]
    Routes --> Auth["API-key authentication<br/>middleware"]
    Auth --> Limiter["Rate limiter<br/>middleware"]
    Limiter --> Controller["Controller"]
    Controller --> Service["executeCodeService"]
    Config[("Language<br/>configuration")] --> Service
    Service --> Utils["Docker utilities"]
    Utils --> Container["🐳 Isolated container"]
```

<br>
<br>

| Layer | Responsibility |
|---|---|
| Routes | Receive HTTP requests |
| Authentication middleware | Validates the API key before allowing access |
| Rate limiter middleware | Decides whether the client may make another request |
| Controller | Validates the request |
| Execution service | Manages the execution lifecycle through `executeCodeService` |
| Language configuration | Supplies image, filename, compile command and run command |
| Docker utilities | Container creation, source transfer, compilation, execution and cleanup |

<br>

## Execution Flow

<br>

```mermaid
flowchart TD
    A(["Client request"]) --> B["Express route"]
    B --> C{"Valid API key?"}
    C -- No --> R(["HTTP 401"])
    C -- Yes --> D{"Token available?"}
    D -- No --> S(["HTTP 429"])
    D -- Yes --> E{"Request valid?"}
    E -- No --> V(["Validation error response"])
    E -- Yes --> F["Execution service"]
    F --> G["Load language configuration"]
    G --> H["Create Docker container"]
    H --> I["Create source archive"]
    I --> J["Transfer source into container"]
    J --> K{"Compile command configured?"}
    K -- "Yes: C++, C, Java" --> L["Compile"]
    K -- "No: Python, JavaScript" --> N["Execute code"]
    L --> M{"Compiled successfully?"}
    M -- Yes --> N
    M -- No --> O["Capture result"]
    N --> O["Capture stdout, stderr,<br/>exit code and execution time"]
    O --> P["Remove container"]
    P --> Q(["HTTP response"])
```

<br>

Container removal happens in a `finally` block, so cleanup is attempted even when a step fails.

<br>

## Quick Start

### Prerequisites

- Node.js and npm
- Docker, installed and running

<br>

### 1. Clone and install

```bash
git clone https://github.com/rizviammar579/docker-code-execution-engine
cd docker-code-execution-engine
npm install
```

<br>

### 2. Configure API authentication

The execution endpoint requires an API key. Set the `API_KEY` environment variable before starting the server.

**Linux/macOS:**

```bash
export API_KEY="your-secret-api-key"
```

**Windows PowerShell:**

```powershell
$env:API_KEY = "your-secret-api-key"
```

Keep the key private and do not commit it to version control.

<br>

### 3. Build the Docker images

Build one image for each language. Replace the placeholders with the matching Dockerfile path and build context:

```bash
docker build -t cpp-execution-env:1.0 -f ./docker/cpp/Dockerfile .
docker build -t c-execution-env:1.0 -f ./docker/c/Dockerfile .
docker build -t python-execution-env:1.0 -f ./docker/python/Dockerfile .
docker build -t java-execution-env:1.0 -f ./docker/java/Dockerfile .
docker build -t javascript-execution-env:1.0 -f ./docker/javascript/Dockerfile .
```

<br>

### 4. Run the server

Development:

```bash
npm run dev
```

Production:

```bash
npm run build
npm start
```

<br>

### 5. Check it

```bash
curl http://localhost:3000/health
```

<br>

📘 More detail and troubleshooting: [Setup Guide](docs/SETUP.md)

<br>

## API

Local base URL: `http://localhost:3000`

| Method | Endpoint | Purpose | Authentication | Rate limited |
|---|---|---|---|---|
| `GET` | `/health` | Server health | No | No |
| `POST` | `/api/execute` | Execute code | API key required | Yes |

<br>

### `GET /health`

```json
{
  "status": "ok",
  "message": "Docker Execution Engine is running"
}
```

<br>

### `POST /api/execute`

This endpoint requires an API key in the `x-api-key` request header.

<br>

| Field | Type | Required | Description |
|---|---|---|---|
| `language` | string | ✅ | `cpp`, `c`, `python`, `java` or `javascript` |
| `code` | string | ✅ | Non-empty source code, up to 100 KB |
| `stdin` | string | ❌ | Program input |

<br>

#### Example: C++

```bash
curl -X POST http://localhost:3000/api/execute \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d '{"language":"cpp","code":"#include <iostream>\nint main() { std::cout << \"Hello World\"; }","stdin":""}'
```

<br>

#### Example: stdin with Python

```bash
curl -X POST http://localhost:3000/api/execute \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d '{"language":"python","code":"print(input())","stdin":"hello"}'
```

<br>

#### Example: Java with Main class

```bash
curl -X POST http://localhost:3000/api/execute \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d '{"language":"java","code":"public class Main { public static void main(String[] args) { System.out.println(\"Hello\"); } }"}'
```

<br>

### Response fields

| Field | Description |
|---|---|
| `status` | Execution outcome |
| `stdout` | Captured standard output |
| `stderr` | Captured standard error |
| `exitCode` | Exit code |
| `executionTime` | Execution time |

<br>

### Example Response

A successful code execution returns a JSON response similar to:

```json
{
  "status": "success",
  "stdout": "Hello World\n",
  "stderr": "",
  "exitCode": 0,
  "executionTime": 12
}
```

- `status`: Execution status.
- `stdout`: Standard output produced by the program.
- `stderr`: Standard error output.
- `exitCode`: Process exit code (`0` indicates success).
- `executionTime`: Execution duration in milliseconds.

<br>

### Execution statuses

| Status | Meaning |
|---|---|
| ✅ `success` | Program ran successfully |
| 🔨 `compilation_error` | Compilation failed |
| 💥 `runtime_error` | Program failed while running |
| ⏱️ `timeout` | Execution time limit exceeded |
| ⌛ `compilation_timeout` | Compilation time limit exceeded |
| 📤 `output_limit_exceeded` | Output limit exceeded |

<br>

### Authentication errors

Requests with a missing or invalid API key are rejected with HTTP `401 Unauthorized`.

Authentication is checked before rate limiting and code execution.

<br>

📘 Full details: [API Reference](docs/API.md)

<br>

## Security and Isolation

Submitted code is treated as untrusted. Several restrictions work together to limit what it can do.

<br>

| Restriction | Setting | Why it matters |
|---|---|---|
| Memory | 512 MB | Limits memory exhaustion |
| CPU | 1 CPU | Stops one run from using every core |
| Processes | PID limit 64 | Contains fork bombs |
| Network | Disabled | Blocks downloads, data exfiltration and network attacks |
| Capabilities | All dropped | Removes privileged kernel operations |
| Privileges | `no-new-privileges` | Prevents gaining privileges through setuid programs |
| Root filesystem | Read-only | Prevents changes to the image's files |
| `/workspace` | 128 MB tmpfs | Bounded, temporary space for source and build output |
| `/tmp` | 64 MB tmpfs | Bounded scratch space |
| User | UID/GID 1000 | Code does not run as root |

<br>

> ⚠️ These measures reduce risk but do not guarantee isolation. Containers share the host kernel, so review and test the design further before exposing it to untrusted users.

<br>

## Execution Limits

| Limit | Value |
|---|---|
| Compilation timeout | 10 seconds |
| Execution timeout | 5 seconds |
| Execution stdout / stderr | 1 MB each |
| Compilation stdout / stderr | 1 MB each |
| Source code | 100 KB |
| JSON request body | 110 KB |

<br>

> The 110 KB limit covers the whole request: `code`, `stdin`, field names and JSON escaping. A source file under 100 KB can still exceed it.

<br>

## Rate Limiting

Each client IP has a bucket of tokens, held in an in-memory `Map`.

<br>

| Setting | Value |
|---|---|
| Capacity | 5 tokens |
| Refill rate | 1 token per second |
| Cost per request | 1 token |
| Stale bucket threshold | 10 minutes |
| Cleanup interval | 1 minute |

<br>
<br>
<br>

```mermaid
flowchart TD
    A["Request from IP"] --> B["Get or create bucket"]
    B --> C["Refill for elapsed time,<br/>capped at 5"]
    C --> D{"At least 1 token?"}
    D -- Yes --> E["Consume 1 token and continue"]
    D -- No --> F["Reject with HTTP 429"]
```

<br>
<br>

**Example:** a new client sends requests in quick succession.

<br>

| Moment | Result |
|---|---|
| Requests 1 to 5, at once | Allowed, bucket is now empty |
| Request 6, immediately | Rejected with `429` |
| About 1 second later | One token refilled, one request allowed |
| After a long pause | Bucket holds 5 again, never more |

<br>

- The limiter applies to `/api/execute`, not `/health`.
- It runs after authentication and before the controller, so requests that fail validation still consume a token.
- State resets on restart and is not shared between processes.
- Express `trust proxy` is not enabled. Behind a reverse proxy, clients may share one bucket.

<br>

## Testing

<br>

```bash
npm run test                           # all test suite
npm run test:functional    
npm run test:languages    
npm run test:rate-limiter    
npm run test:middleware/rate-limiter    
npm run test:middleware/auth    
```

<br>
<br>

| Test file | Coverage |
|---|---|
| `execution.test.ts` | Health, C++ execution, stdin and empty stdin, compilation and runtime errors, both timeouts, larger programs, output limits |
| `languages.test.ts` | Execution and stdin for all five languages |
| `rate-limiter.test.ts` | Initial capacity, independent IPs, refill, stale cleanup |
| `rate-limiter-middleware.test.ts` | Allowed requests, HTTP 429, separate IP limits |
| `auth-middleware.test.ts` | Valid API keys, unauthorized requests, HTTP 401 |

<br>

✅ The test suite has passed. Execution and language tests need Docker running and the images built.

<br>
<br>


## 📂 Project Structure

<br>

```text
docker-code-execution-engine/
├── docker/
│   ├── cpp/
│   ├── c/
│   ├── python/
│   ├── java/
│   └── javascript/
├── src/
│   ├── config/
│   │   ├── docker.ts
│   │   └── languages.config.ts
│   ├── controllers/
│   │   └── execution.controller.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   └── rate-limiter.middleware.ts
│   ├── routes/
│   │   └── execution.routes.ts
│   ├── services/
│   │   ├── execution.service.ts
│   │   └── rate-limiter.service.ts
│   ├── types/
│   │   └── execution.types.ts
│   ├── app.ts
│   └── server.ts
├── test/
│   ├── execution.test.ts
│   ├── languages.test.ts
│   ├── rate-limiter.test.ts
│   ├── rate-limiter-middleware.test.ts
│   └── auth-middleware.test.ts
├── docs/
│   ├── API.md
│   └── SETUP.md
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

<br>

## Engineering Decisions

<br>

| Decision | Reasoning |
|---|---|
| Docker containers | Keep untrusted code apart from the application and allow per-run restrictions |
| One image per language | Each environment holds its own toolchain and can change independently |
| Central language configuration | Adds or changes language behavior without separate service classes |
| Source transfer with tar-stream | Builds the archive for copying source into the container, avoiding shell quoting of code |
| Compilation only when configured | Python and JavaScript run directly through their runtimes |
| Non-root containers | Reduces the impact if submitted code misbehaves |
| Removal after execution | Prevents leftover files and processes, and frees resources |
| Time and output limits | Stop endless loops and excessive output from tying up the server |
| API-key authentication | Restricts access to the execution endpoint to clients with the configured key |
| Token bucket | Allows short bursts while limiting the sustained request rate |

<br>


## Future Improvements

These are **ideas, not existing features**.

- [ ] Persistent or distributed rate limiting
- [ ] More programming languages
- [ ] Better execution observability
- [ ] More comprehensive security testing
- [ ] Queue-based execution for high concurrency
- [ ] Additional resource monitoring
