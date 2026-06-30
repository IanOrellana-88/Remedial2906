import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import limiter from "./src/middlewares/limiter.js";

// Routes
import userRoutes from "./src/routes/userRoutes.js";
import donationRoutes from "./src/routes/donationRoutes.js";
import wompiRoutes from "./src/routes/wompiRoutes.js";

const app = express();

// Middlewares
app.use(express.json());
app.use(cookieParser());
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true,
}));

// Rate limiting (5 minutos, 100 peticiones)
app.use(limiter);

// Routes
app.use("/api/users", userRoutes);
app.use("/api/donations", donationRoutes);
app.use("/api/wompi", wompiRoutes);

// Health check
app.get("/", (req, res) => {
  res.json({ message: "API working" });
});

export default app;