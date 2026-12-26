// Express server setup
import express from "express";
import cors from "cors";
// load .env!
import "./config/dotenv.js";
// connect to MySQL!
import db from "./config/db.js";
// create tables if not exists!
import { initDatabase } from "./utils/initDB.js";
initDatabase();
// setup routes register + login
import authRoutes from "./routes/authRoutes.js";
// setup routes for create exam + add questions with update & delete
import examRoutes from "./routes/examRoutes.js";
import questionRoutes from "./routes/questionRoutes.js";
import studentExamRoutes from "./routes/studentExamRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
// setup routes for teacher dashboard
import teacherRoutes from "./routes/teacherRoutes.js";
import { apiLimiter } from "./middleware/rateLimiters.js";

const app = express();

// CORS setup
const defaultCorsOrigins = [
  "http://127.0.0.1:5501",
  "http://localhost:5501",
  "http://127.0.0.1:5500",
  "http://localhost:5500",
];
const corsOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(",").map((origin) => origin.trim()).filter(Boolean)
  : defaultCorsOrigins;

app.use(
  cors({
    origin: corsOrigins,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);
// Parse JSON
app.use(express.json());

app.use("/api", apiLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/questions", questionRoutes);
app.use("/api/student", studentExamRoutes, studentRoutes);
app.use("/api/teacher", teacherRoutes);
app.get("/health", (req, res) => {
  res.send("Server is healthy");
});
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(` Server running on port ${PORT}`);
  console.log(`view on http://localhost:${PORT}/`);
});
