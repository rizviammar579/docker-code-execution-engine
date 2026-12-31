import app from "./app.js";
import "dotenv/config";

if (!process.env.EXECUTION_ENGINE_API_KEY) {
    throw new Error(
        "EXECUTION_ENGINE_API_KEY is not configured."
    );
}

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});