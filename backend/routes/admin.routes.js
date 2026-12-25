import express from "express";
import {
  dashboardDoctorSchedules,
  dashboardDoctors,
  dashboardStats,
  deleteDoctor,
  markDoctorDateUnavailable,
  markDoctorUnavailable,
  restoreDoctorDateAvailability,
  updateDoctor,
} from "../controllers/admin.controller.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();
router.get("/doctors", authMiddleware("admin"), dashboardDoctors);
router.get("/doctors/:id/schedules", authMiddleware("admin"), dashboardDoctorSchedules);
router.patch("/doctors/:id", authMiddleware("admin"), updateDoctor);
router.post("/doctors/:id/schedules/:scheduleId/unavailable", authMiddleware("admin"), markDoctorUnavailable);
router.post("/doctors/:id/dates/:date/unavailable", authMiddleware("admin"), markDoctorDateUnavailable);
router.delete("/doctors/:id/dates/:date/unavailable", authMiddleware("admin"), restoreDoctorDateAvailability);
router.delete("/doctors/:id", authMiddleware("admin"), deleteDoctor);
router.get("/stats", authMiddleware("admin"), dashboardStats);
export default router;
