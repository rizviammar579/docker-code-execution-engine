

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

## 2. Build Docker Execution Images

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

## 3. Configure API Authentication

The execution endpoint requires an API key for authentication.

Set the `API_KEY` environment variable before starting the server.

**Linux/macOS:**

```bash
export API_KEY="your-secret-api-key"
```

**Windows PowerShell:**

```powershell
$env:API_KEY = "your-secret-api-key"
```

Use a strong, randomly generated API key and keep it private. Do not commit the key to version control.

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

Send a request to execute a Python program:

```bash
curl -X POST http://localhost:3000/api/execute \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-secret-api-key" \
  -d '{"language":"python","code":"print(\"Hello World\")"}'
```

This verifies that the API can authenticate a request and execute code using the Python Docker image.

For request fields, supported languages and response details, see the [API Reference](API.md).

<br>

## 6. Run Tests

Make sure Docker is running and all five execution images have been built before running the tests.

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
| HTTP 401 Unauthorized | Check that the `x-api-key` header contains the correct API key and that `API_KEY` is configured on the server. |
| Code execution fails | Check that the required language image exists and Docker is running. |

<br>

**Note:** Access to the Docker group on Linux grants root-level privileges. Only grant this permission to trusted users.

