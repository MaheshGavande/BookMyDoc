import Doctor from "../models/doctor.model.js";
import DoctorSchedule from "../models/doctorSchedule.model.js";
import Appointment from "../models/appointment.model.js";
import Slot from "../models/slot.model.js";

export const getDoctors = async (req, res) => {
  const q = String(req.query.q || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const filter = { $or: [{ name: new RegExp(q, "i") }, { specialty: new RegExp(q, "i") }] };
  const [items, total] = await Promise.all([
    Doctor.find(filter).sort("name").skip((page - 1) * 6).limit(6), Doctor.countDocuments(filter)]);
  res.json({ items, pages: Math.max(1, Math.ceil(total / 6)) });
};
export const getSlots = async (req, res) => {
  const bookedSlotIds = await Appointment.distinct("slot", {
    status: { $in: ["pending", "accepted"] },
  });
  res.json(await Slot.find({
    doctor: req.params.id,
    isBooked: { $ne: true },
    _id: { $nin: bookedSlotIds },
    startsAt: { $gt: new Date() },
    isUnavailable: { $ne: true },
  }).sort("startsAt"));
};

export const addDoctor = async (req, res) => {
  const doctor = new Doctor(req.body);
  await doctor.validate();
  res.status(201).json(await doctor.save());
};
// One or many times. Times that already exist are skipped.
export const addSlots = async (req, res) => {
  const doctor = await Doctor.findById(req.params.id).select("unavailableDates");
  if (!doctor) return res.status(404).json({ message: "Doctor not found" });
  const unavailableDates = new Set(doctor.unavailableDates || []);
  const indiaDate = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const indiaDateKey = (date) => {
    const parts = Object.fromEntries(indiaDate.formatToParts(date).map(({ type, value }) => [type, value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  };
  const times = [req.body.times].flat()
    .map((time) => new Date(time))
    .filter((time) => time > new Date() && !unavailableDates.has(indiaDateKey(time)));
  if (!times.length || times.length > 500) return res.status(400).json({ message: "Choose between 1 and 500 future times on available dates" });
  const schedule = req.body.schedule;
  if (schedule) {
    const validDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
    const validTime = (value) => typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
    if (!validDate(schedule.from) || !validDate(schedule.to) || schedule.from > schedule.to
      || !Array.isArray(schedule.days) || !schedule.days.length
      || schedule.days.some((day) => !Number.isInteger(day) || day < 0 || day > 6)
      || !validTime(schedule.start) || !validTime(schedule.end) || schedule.end <= schedule.start
      || !Number.isInteger(schedule.minutes) || schedule.minutes < 10 || schedule.minutes > 240) {
      return res.status(400).json({ message: "Schedule details are invalid" });
    }
  }
  const result = await Slot.bulkWrite(times.map((startsAt) => ({
    updateOne: { filter: { doctor: req.params.id, startsAt }, update: { $setOnInsert: { isBooked: false } }, upsert: true },
  })));
  if (schedule) {
    await DoctorSchedule.create({
      doctor: req.params.id,
      fromDate: new Date(`${schedule.from}T00:00:00Z`),
      toDate: new Date(`${schedule.to}T00:00:00Z`),
      days: [...new Set(schedule.days)],
      startTime: schedule.start,
      endTime: schedule.end,
      minutes: schedule.minutes,
      addedSlots: result.upsertedCount,
    });
  }
  res.status(201).json({ added: result.upsertedCount });
};
