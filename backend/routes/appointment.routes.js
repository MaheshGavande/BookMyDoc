import express from "express";
import * as appointment from "../controllers/appointment.controller.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();
router.post("/", authMiddleware("user"), appointment.requestAppointment);
router.get("/", authMiddleware("user"), appointment.myAppointments);
router.patch("/:id/reschedule", authMiddleware("user"), appointment.rescheduleAppointment);
router.patch("/:id/cancel", authMiddleware("user"), appointment.cancelAppointment);
router.get("/admin", authMiddleware("admin"), appointment.allAppointments);
router.patch("/admin/:id", authMiddleware("admin"), appointment.decideAppointment);
export default router;
