import mongoose from "mongoose";

export default mongoose.model("DoctorSchedule", new mongoose.Schema({
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true },
  fromDate: { type: Date, required: true },
  toDate: { type: Date, required: true },
  days: { type: [Number], required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  minutes: { type: Number, required: true },
  addedSlots: { type: Number, required: true, min: 0 },
  unavailableDates: { type: [String], default: [] },
}, { timestamps: true }));
