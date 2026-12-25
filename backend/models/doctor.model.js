import mongoose from "mongoose";
const text = { type: String, required: true, trim: true };
export default mongoose.model("Doctor", new mongoose.Schema({
  name: text, specialty: text, education: text, email: text, phone: text,
  age: { type: Number, required: true, min: 21, max: 100 },
  unavailableDates: { type: [String], default: [] },
}));
