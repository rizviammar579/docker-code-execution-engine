import express from "express";

const app = express();
const PORT = 3000;

app.use(express.json());

app.get("/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        message: "Docker Execution Engine is running"
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});