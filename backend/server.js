import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { connectDB } from "./config/db.js";
import authRouter from "./routes/auth.routes.js";
import adminRouter from "./routes/admin.routes.js";
import doctorRouter from "./routes/doctor.routes.js";
import appointmentRouter from "./routes/appointment.routes.js";
import contactRouter from "./routes/contact.routes.js";

const app = express();
app.set("trust proxy", 1);
const origins = ["http://localhost:5173", "http://localhost:5174", process.env.USER_FRONTEND_URL, process.env.ADMIN_FRONTEND_URL].filter(Boolean);
app.use(cors({ origin: origins, credentials: true }));
app.use(express.json(), cookieParser());

app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/doctor", doctorRouter);
app.use("/api/appointment", appointmentRouter);
app.use("/api/contact", contactRouter);

app.get("/", (req, res) => res.json({ success: true, message: "Welcome to the Clinic API" }));

app.use((error, req, res, next) => {
  const bad = ["ValidationError", "CastError", "MulterError"].includes(error.name);
  const status = error.code === 11000 ? 409 : bad ? 400 : 500;
  if (status === 500) console.error(error);
  res.status(status).json({ success: false, message: status === 500 ? "Something went wrong" : status === 409 ? "That already exists" : error.message });
});

await connectDB();
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server started on http://localhost:${PORT}`));
