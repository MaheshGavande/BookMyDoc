import mongoose from "mongoose";
const ref = (model) => ({ type: mongoose.Schema.Types.ObjectId, ref: model, required: true });
export default mongoose.model("Appointment", new mongoose.Schema({
  user: ref("User"), slot: ref("Slot"),
  status: { type: String, enum: ["pending", "accepted", "rejected", "cancelled"], default: "pending" },
}, { timestamps: true }));
