
# Setup Guide

Run all commands from the project root.

<br>

## Prerequisites

Make sure you have the following installed:

- **Node.js** and npm
- **Docker** installed and running
- Permission to access the Docker daemon

<br>

Verify your installations:

```bash
node --version
npm --version
docker info
```

<br>

## 1. Install Dependencies

Install the project dependencies:

```bash
npm install
```

<br>

## 2. Configure API Authentication

The execution endpoint is protected using API-key authentication.

The server expects an API key through the `API_KEY` environment variable. Configure it before starting the server.

### Linux/macOS

```bash
export API_KEY="your-secret-api-key"
```

### Windows PowerShell

```powershell
$env:API_KEY = "your-secret-api-key"
```

Use a strong secret key and keep it private. Do not commit your API key to version control.

The same key must be supplied by clients through the `x-api-key` request header when calling `POST /api/execute`.

<br>

## 3. Build Docker Execution Images

The execution engine requires five separate Docker images, one for each supported programming language.

<br>

Run these commands from the project root:

```bash
docker build -t cpp-execution-env:1.0 -f ./docker/cpp/Dockerfile .
docker build -t c-execution-env:1.0 -f ./docker/c/Dockerfile .
docker build -t python-execution-env:1.0 -f ./docker/python/Dockerfile .
docker build -t java-execution-env:1.0 -f ./docker/java/Dockerfile .
docker build -t javascript-execution-env:1.0 -f ./docker/javascript/Dockerfile .
```

<br>

**Important:** The final `.` specifies the project root as the Docker build context.

<br>

Verify that all images have been created:

```bash
docker image ls
```

<br>

You should find these five images:

| Image | Version |
|---|---|
| `cpp-execution-env` | `1.0` |
| `c-execution-env` | `1.0` |
| `python-execution-env` | `1.0` |
| `java-execution-env` | `1.0` |
| `javascript-execution-env` | `1.0` |

<br>

## 4. Start the Server

### Development

Start the development server using:

```bash
npm run dev
```

<br>

### Production

Build the TypeScript project:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

The server listens on port `3000`.

<br>

## 5. Verify the Installation

<br>

### Health Check

Send a GET request to verify that the server is running:

```bash
curl http://localhost:3000/health
```

Expected response:

```json
{
  "status": "ok",
  "message": "Docker Execution Engine is running"
}
```

<br>

### Test Code Execution

Send a request to execute a Python program.

Replace `YOUR_API_KEY` with the API key configured in the environment:

```bash
curl -X POST http://localhost:3000/api/execute \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d '{"language":"python","code":"print(\"Hello World\")"}'
```

This verifies that the API can authenticate the request, accept the code and execute it using the Python Docker image.

<br>

### Test Authentication

Try sending a request without the API key:

```bash
curl -i -X POST http://localhost:3000/api/execute \
  -H "Content-Type: application/json" \
  -d '{"language":"python","code":"print(\"Hello World\")"}'
```

The server should reject the request with HTTP `401 Unauthorized`.

You can also test with an incorrect API key:

```bash
curl -i -X POST http://localhost:3000/api/execute \
  -H "Content-Type: application/json" \
  -H "x-api-key: invalid-key" \
  -d '{"language":"python","code":"print(\"Hello World\")"}'
```

This request should also return HTTP `401 Unauthorized`.

<br>

### Test Rate Limiting

Send multiple authenticated requests quickly using the same client IP:

```bash
for i in {1..6}; do
  curl -i -X POST http://localhost:3000/api/execute \
    -H "Content-Type: application/json" \
    -H "x-api-key: YOUR_API_KEY" \
    -d '{"language":"python","code":"print(\"Hello World\")"}'
done
```

The default token bucket allows 5 requests initially and refills at 1 token per second.

When the available tokens are exhausted, additional requests should receive HTTP `429 Too Many Requests`.

<br>

For request fields, supported languages and response details, see the [API Reference](API.md).

<br>

## 6. Run Tests

Make sure Docker is running and all five execution images have been built before running the execution tests.

<br>

Run the complete test suite:

```bash
npm run test
```

<br>

Run specific test groups:

```bash
npm run test:functional
npm run test:languages
```

<br>

Run rate limiter service tests:

```bash
npm run test:rate-limiter
```

<br>

Run rate limiter middleware tests:

```bash
npm run test:middleware/rate-limiter
```

<br>

Run authentication middleware tests:

```bash
npm run test:middleware/auth
```

<br>

## Troubleshooting

<br>

| Problem | What to check |
|---|---|
| Cannot connect to Docker | Ensure Docker is installed and running. Check using `docker info`. |
| Permission denied on Docker socket | Ensure your user has permission to access the Docker daemon. |
| Docker image not found | Rebuild the required image and verify its tag using `docker image ls`. |
| Port 3000 already in use | Stop the process currently using port 3000. |
| Requests return HTTP 401 | Check that `API_KEY` is configured and that the request includes the correct `x-api-key` header. |
| Requests return HTTP 429 | The rate limit has been exceeded. Wait for tokens to refill. |
| Code execution fails | Check that the required language image exists and Docker is running. |

<br>

**Note:** Access to the Docker group on Linux grants root-level privileges. Only grant this permission to trusted users.
