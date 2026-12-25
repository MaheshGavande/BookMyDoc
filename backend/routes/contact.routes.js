import express from "express";
import { rateLimit } from "express-rate-limit";
import { submitContactMessage } from "../controllers/contact.controller.js";

const router = express.Router();
const limit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5 });
router.post("/", limit, submitContactMessage);
export default router;
