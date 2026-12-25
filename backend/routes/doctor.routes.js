import express from "express";
import { getDoctors, getSlots, addDoctor, addSlots } from "../controllers/doctor.controller.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();
router.get("/", getDoctors);
router.get("/:id/slots", getSlots);
router.post("/", authMiddleware("admin"), addDoctor);
router.post("/:id/slots", authMiddleware("admin"), addSlots);
export default router;
