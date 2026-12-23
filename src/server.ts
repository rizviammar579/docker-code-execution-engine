import express, { type Request, type Response } from "express";

const app = express();
const PORT: number = 3000;

app.use(express.json());

app.get("/health", (req: Request, res: Response) => {
    res.status(200).json({
        status: "ok",
        message: "Docker Execution Engine is running"
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});