import mongoose from "mongoose";
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  age: { type: Number, min: 0, max: 120 },
  gender: { type: String, enum: ["Male", "Female"] },
  password: { type: String, required: true },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  isVerified: { type: Boolean, default: false },
  verificationOTP: String,
  verificationOTPExpires: Date,
  resetPasswordOTP: String,
  resetPasswordOTPExpires: Date,
}, { timestamps: true });
export default mongoose.model("User", userSchema);
