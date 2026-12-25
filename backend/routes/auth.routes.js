import express from "express";
import { rateLimit } from "express-rate-limit";
import * as auth from "../controllers/auth.controller.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

const limit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  validate: { forwardedHeader: false },
});

router.post("/verify-email", limit, auth.verifyEmail);
router.patch("/profile", authMiddleware("user"), auth.updateProfile);
router.delete("/profile", authMiddleware("user"), auth.deleteAccount);
for (const [prefix, role] of [["", "user"], ["/admin", "admin"]]) {
  router.get(`${prefix}/session`, auth.session(role));
  router.post(`${prefix}/register`, limit, auth.register(role));
  router.post(`${prefix}/login`, limit, auth.login(role));
  router.post(`${prefix}/forgot-password`, limit, auth.forgotPassword(role));
  router.post(`${prefix}/reset-password`, limit, auth.resetPassword(role));
  router.get(`${prefix}/me`, authMiddleware(role), auth.me);
  router.post(`${prefix}/logout`, auth.logout(role));
}
export default router;
