import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Appointment from "../models/appointment.model.js";
import Slot from "../models/slot.model.js";
import User from "../models/user.model.js";
import { sendVerificationEmail, sendForgotPasswordEmail } from "../utils/emailService.js";

const newOTP = () => ({ code: String(randomInt(100000, 1000000)), expires: Date.now() + 10 * 60 * 1000 });
const reply = (res, status, message, extra) => res.status(status).json({ success: status < 400, message, ...extra });
const cookie = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" };
const valid = (...values) => values.every((v) => typeof v === "string" && v.trim());
const byEmail = (email, role) => User.findOne({ email: email.trim().toLowerCase(), role });

export const register = (role) => async (req, res) => {
  const { name, email, password, adminCode, phone, age, gender } = req.body;
  if (!valid(name, email, password) || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8)
    return reply(res, 400, "Enter a name, a valid email and a password of 8+ characters");
  const numericAge = Number(age);
  if (role === "user" && (!Number.isInteger(numericAge) || numericAge < 0 || numericAge > 120 || !["Male", "Female"].includes(gender)))
    return reply(res, 400, "Enter an age between 0 and 120 and choose Male or Female");
  if (role === "admin" && (!process.env.ADMIN_SIGNUP_CODE || adminCode !== process.env.ADMIN_SIGNUP_CODE))
    return reply(res, 403, "Wrong admin signup code");

  let user = await User.findOne({ email: email.trim().toLowerCase() });
  if (user?.isVerified) return reply(res, 400, "User already exists");
  // An unverified account can register again, which sends a fresh code
  user ??= new User({ email });
  const otp = newOTP();
  user.set({
    name,
    email,
    phone: typeof phone === "string" ? phone.trim() : undefined,
    age: role === "user" ? numericAge : undefined,
    gender: role === "user" ? gender : undefined,
    role,
    password: await bcrypt.hash(password, 10),
    verificationOTP: otp.code,
    verificationOTPExpires: otp.expires,
  });
  await user.save();
  await sendVerificationEmail(user.email, name, otp.code);
  reply(res, 201, "Check your email for the 6-digit verification code");
};

export const verifyEmail = async (req, res) => {
  const { email, otp } = req.body;
  if (!valid(email, otp)) return reply(res, 400, "Email and OTP are required");
  const user = await User.findOne({ email: email.trim().toLowerCase(), verificationOTP: otp, verificationOTPExpires: { $gt: Date.now() } });
  if (!user) return reply(res, 400, "Invalid or expired OTP");
  user.set({ isVerified: true, verificationOTP: undefined, verificationOTPExpires: undefined });
  await user.save();
  reply(res, 200, "Email verified. You can now log in.");
};

export const login = (role) => async (req, res) => {
  const { email, password } = req.body;
  if (!valid(email, password)) return reply(res, 400, "Email and password are required");
  const user = await byEmail(email, role);
  if (!user || !(await bcrypt.compare(password, user.password))) return reply(res, 400, "Invalid email or password");
  if (!user.isVerified) return reply(res, 401, "Please verify your email before logging in");
  const token = jwt.sign({ id: user.id, role }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.cookie(`${role}Token`, token, { ...cookie, maxAge: 7 * 24 * 60 * 60 * 1000 });
  reply(res, 200, "Login successful", { user: { name: user.name, email: user.email, phone: user.phone || "", age: user.age, gender: user.gender, role } });
};

export const me = async (req, res) => {
  const user = await User.findById(req.user.id).select("name email phone age gender role");
  user ? reply(res, 200, "OK", { user }) : reply(res, 401, "Please log in");
};

export const session = (role) => async (req, res) => {
  const token = req.cookies[`${role}Token`];
  if (!token) return reply(res, 200, "No active session", { user: null });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (!["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes(error.name)) throw error;
    res.clearCookie(`${role}Token`, cookie);
    return reply(res, 200, "No active session", { user: null });
  }
  if (typeof payload !== "object" || payload.role !== role || !payload.id) {
    res.clearCookie(`${role}Token`, cookie);
    return reply(res, 200, "No active session", { user: null });
  }

  const user = await User.findById(payload.id).select("name email phone age gender role");
  if (!user) {
    res.clearCookie(`${role}Token`, cookie);
    return reply(res, 200, "No active session", { user: null });
  }
  reply(res, 200, "Session restored", { user });
};

export const updateProfile = async (req, res) => {
  const { name, phone, age, gender } = req.body;
  const numericAge = Number(age);
  if (typeof name !== "string" || !name.trim())
    return reply(res, 400, "Name is required");
  if (phone !== undefined && typeof phone !== "string")
    return reply(res, 400, "Phone number must be text");
  if (!Number.isInteger(numericAge) || numericAge < 0 || numericAge > 120)
    return reply(res, 400, "Enter an age between 0 and 120");
  if (!["Male", "Female"].includes(gender))
    return reply(res, 400, "Choose Male or Female");

  const user = await User.findById(req.user.id);
  if (!user) return reply(res, 404, "User not found");
  user.set({ name: name.trim(), phone: phone?.trim() || "", age: numericAge, gender });
  await user.save();
  reply(res, 200, "Profile updated", {
    user: { name: user.name, email: user.email, phone: user.phone || "", age: user.age, gender: user.gender, role: user.role },
  });
};

export const deleteAccount = async (req, res) => {
  const user = await User.findOne({ _id: req.user.id, role: "user" });
  if (!user) return reply(res, 404, "User not found");

  const appointments = await Appointment.find({ user: user._id }).select("slot status");
  const occupiedSlotIds = appointments
    .filter((appointment) => ["pending", "accepted"].includes(appointment.status))
    .map((appointment) => appointment.slot);

  if (occupiedSlotIds.length) {
    await Slot.updateMany({ _id: { $in: occupiedSlotIds } }, { $set: { isBooked: false } });
  }
  await Appointment.deleteMany({ user: user._id });
  await User.deleteOne({ _id: user._id });

  res.clearCookie("userToken", cookie);
  reply(res, 200, "Account and appointment records deleted");
};

export const logout = (role) => (req, res) => reply(res.clearCookie(`${role}Token`, cookie), 200, "Logged out");

export const forgotPassword = (role) => async (req, res) => {
  if (!valid(req.body.email)) return reply(res, 400, "Email is required");
  const user = await byEmail(req.body.email, role);
  if (!user) return reply(res, 404, "User with this email not found");
  const otp = newOTP();
  user.set({ resetPasswordOTP: otp.code, resetPasswordOTPExpires: otp.expires });
  await user.save();
  await sendForgotPasswordEmail(user.email, user.name, otp.code);
  reply(res, 200, "Password reset OTP sent to your email");
};

export const resetPassword = (role) => async (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!valid(email, otp, newPassword) || newPassword.length < 8) return reply(res, 400, "Email, OTP and a password of 8+ characters are required");
  const user = await User.findOne({ email: email.trim().toLowerCase(), role, resetPasswordOTP: otp, resetPasswordOTPExpires: { $gt: Date.now() } });
  if (!user) return reply(res, 400, "Invalid or expired OTP");
  // The code proves they own the inbox, so the account also counts as verified
  user.set({ password: await bcrypt.hash(newPassword, 10), isVerified: true, resetPasswordOTP: undefined, resetPasswordOTPExpires: undefined });
  await user.save();
  reply(res, 200, "Password reset successful. You can now log in.");
};
