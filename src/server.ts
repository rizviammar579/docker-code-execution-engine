import express, { type Request, type Response } from "express";
import executionRoutes from "./routes/execution.routes.js";

const app = express();
const PORT: number = 3000;

app.use(express.json({limit: "110kb"})); // Set limit to 110KB to accommodate 100KB max code size and additional data

app.use("/api", executionRoutes);

app.get("/health", (req: Request, res: Response) => {
    res.status(200).json({
        status: "ok",
        message: "Docker Execution Engine is running"
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});