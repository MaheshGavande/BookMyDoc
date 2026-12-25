import mongoose from "mongoose";
const slotSchema = new mongoose.Schema({
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true },
  startsAt: { type: Date, required: true },
  isBooked: { type: Boolean, default: false },
  isUnavailable: { type: Boolean, default: false },
});
slotSchema.index({ doctor: 1, startsAt: 1 }, { unique: true });
export default mongoose.model("Slot", slotSchema);
