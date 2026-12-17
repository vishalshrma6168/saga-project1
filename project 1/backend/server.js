
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectdb = require("./config/db");
const app = express();

const userRouter = require("./routes/authroute");
const router = require("./routes/todoroute");
const adminRouter = require("./routes/adminroute");

// Middleware
app.use(cors({
    origin: (origin, callback) => {
        // Vite may move to another port when its default port is already in use.
        // Keep browser access limited to local development hosts.
        if (!origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
            return callback(null, true);
        }
        return callback(new Error("Origin is not allowed by CORS"));
    }
}));

app.use(express.json());

// Routes
app.use("/api/auth", userRouter);
app.use("/api/todo", router);
app.use("/api/admin", adminRouter);

// Database
connectdb();

app.get("/", (req, res) => {
    res.send("Backend connected successfully!");
});

// Server
app.listen(3000, () => {
    console.log("Server is running on port 3000");
});
