import Appointment from "../models/appointment.model.js";
import Doctor from "../models/doctor.model.js";
import DoctorSchedule from "../models/doctorSchedule.model.js";
import Slot from "../models/slot.model.js";
import { sendDoctorRemovedEmail, sendUnavailableDayEmail } from "../utils/emailService.js";

const notifyAppointments = async (appointments, sendEmail) => {
  const results = await Promise.allSettled(appointments.map((appointment) => {
    if (!appointment.user?.email || !appointment.slot?.startsAt) {
      return Promise.reject(new Error("Appointment is missing its user email or slot time"));
    }
    return sendEmail({
      email: appointment.user.email,
      patientName: appointment.user.name || "Patient",
      startsAt: appointment.slot.startsAt,
    });
  }));
  const failures = results.filter((result) => result.status === "rejected");
  failures.forEach((result) => console.error("Could not send booking cancellation email:", result.reason));
  return { sent: results.length - failures.length, failed: failures.length };
};

export const dashboardDoctors = async (req, res) => {
  res.json(await Doctor.find().sort("name"));
};

export const updateDoctor = async (req, res) => {
  const { name, specialty, education, email, phone, age } = req.body;
  const textFields = { name, specialty, education, email, phone };
  if (Object.values(textFields).some((value) => typeof value !== "string" || !value.trim()))
    return res.status(400).json({ message: "Name, specialty, education, email, and phone are required" });

  const normalizedEmail = email.trim();
  if (!/^\S+@\S+\.\S+$/.test(normalizedEmail))
    return res.status(400).json({ message: "Enter a valid doctor email address" });

  const numericAge = Number(age);
  if (!Number.isInteger(numericAge) || numericAge < 21 || numericAge > 100)
    return res.status(400).json({ message: "Doctor age must be a whole number between 21 and 100" });

  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) return res.status(404).json({ message: "Doctor not found" });
  doctor.set({
    name: name.trim(),
    specialty: specialty.trim(),
    education: education.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    age: numericAge,
  });
  await doctor.save();
  res.json(doctor);
};

export const dashboardDoctorSchedules = async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) return res.status(404).json({ message: "Doctor not found" });
  const [schedules, slots] = await Promise.all([
    DoctorSchedule.find({ doctor: doctor._id }).sort({ fromDate: 1, createdAt: 1 }),
    Slot.find({ doctor: doctor._id, startsAt: { $gt: new Date() } }).sort("startsAt"),
  ]);
  res.json({ doctor, schedules, slots });
};

export const dashboardStats = async (req, res) => {
  const [totalDoctors, availableDoctorIds, totalBookings] = await Promise.all([
    Doctor.countDocuments(),
    Slot.distinct("doctor", { startsAt: { $gt: new Date() }, isBooked: false, isUnavailable: { $ne: true } }),
    Appointment.countDocuments(),
  ]);
  res.json({
    totalDoctors,
    availableDoctors: availableDoctorIds.length,
    totalBookings,
  });
};

export const deleteDoctor = async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) return res.status(404).json({ message: "Doctor not found" });

  const slots = await Slot.find({ doctor: doctor._id }).select("_id");
  const slotIds = slots.map((slot) => slot._id);
  const activeAppointments = await Appointment.find({
    slot: { $in: slotIds },
    status: { $in: ["pending", "accepted"] },
  }).populate("user", "name email").populate("slot", "startsAt");
  const futureAppointments = activeAppointments.filter((appointment) => appointment.slot?.startsAt > new Date());
  const relatedAppointmentCount = await Appointment.countDocuments({ slot: { $in: slotIds } });

  await Appointment.deleteMany({ slot: { $in: slotIds } });
  await Slot.deleteMany({ doctor: doctor._id });
  await DoctorSchedule.deleteMany({ doctor: doctor._id });
  await Doctor.deleteOne({ _id: doctor._id });

  const emailResults = await notifyAppointments(futureAppointments, (details) =>
    sendDoctorRemovedEmail({ ...details, doctorName: doctor.name }));
  res.json({
    message: "Doctor and related records deleted.",
    deletedSlots: slots.length,
    deletedAppointments: relatedAppointmentCount,
    emailsSent: emailResults.sent,
    emailFailures: emailResults.failed,
  });
};

export const markDoctorUnavailable = async (req, res) => {
  const { date, startAt, endAt } = req.body;
  const validDate = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
    && !Number.isNaN(Date.parse(`${date}T00:00:00Z`))
    && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
  const start = new Date(startAt);
  const end = new Date(endAt);
  if (!validDate || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())
    || end <= start || end <= new Date() || end - start > 26 * 60 * 60 * 1000 || end - start < 22 * 60 * 60 * 1000)
    return res.status(400).json({ message: "Choose a valid date to mark unavailable" });

  const [doctor, schedule] = await Promise.all([
    Doctor.findById(req.params.id),
    DoctorSchedule.findOne({ _id: req.params.scheduleId, doctor: req.params.id }),
  ]);
  if (!doctor || !schedule) return res.status(404).json({ message: "Doctor or schedule not found" });
  const dateDay = new Date(`${date}T00:00:00Z`).getUTCDay();
  if (date < schedule.fromDate.toISOString().slice(0, 10)
    || date > schedule.toDate.toISOString().slice(0, 10)
    || !schedule.days.includes(dateDay))
    return res.status(400).json({ message: "Choose a working day inside this schedule's date range" });

  const slots = await Slot.find({
    doctor: doctor._id,
    startsAt: { $gte: start, $lt: end, $gt: new Date() },
  }).select("_id");
  const slotIds = slots.map((slot) => slot._id);
  const activeAppointments = await Appointment.find({
    slot: { $in: slotIds },
    status: { $in: ["pending", "accepted"] },
  }).populate("user", "name email").populate("slot", "startsAt");

  await Promise.all([
    Doctor.updateOne({ _id: doctor._id }, { $addToSet: { unavailableDates: date } }),
    DoctorSchedule.updateOne({ _id: schedule._id }, { $addToSet: { unavailableDates: date } }),
    Slot.updateMany({ _id: { $in: slotIds } }, { $set: { isUnavailable: true, isBooked: false } }),
    Appointment.updateMany(
      { slot: { $in: slotIds }, status: { $in: ["pending", "accepted"] } },
      { $set: { status: "cancelled" } },
    ),
  ]);

  const emailResults = await notifyAppointments(activeAppointments, (details) =>
    sendUnavailableDayEmail({ ...details, doctorName: doctor.name }));
  res.json({
    message: "Doctor marked unavailable for this date.",
    cancelledBookings: activeAppointments.length,
    emailsSent: emailResults.sent,
    emailFailures: emailResults.failed,
  });
};

export const markDoctorDateUnavailable = async (req, res) => {
  const { date } = req.params;
  const validDate = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
    && !Number.isNaN(Date.parse(`${date}T00:00:00Z`))
    && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
  if (!validDate) return res.status(400).json({ message: "Choose a valid date to mark unavailable" });

  const dateKey = (value) => new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value).reduce((parts, part) => {
    parts[part.type] = part.value;
    return parts;
  }, {});
  const todayParts = dateKey(new Date());
  const today = `${todayParts.year}-${todayParts.month}-${todayParts.day}`;
  if (date < today) return res.status(400).json({ message: "Past dates cannot be marked unavailable" });

  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) return res.status(404).json({ message: "Doctor not found" });
  if (doctor.unavailableDates.includes(date))
    return res.status(409).json({ message: "Doctor is already marked unavailable for this date" });

  const start = new Date(`${date}T00:00:00+05:30`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  const dateDay = new Date(`${date}T00:00:00Z`).getUTCDay();
  const [schedules, slots] = await Promise.all([
    DoctorSchedule.find({ doctor: doctor._id }),
    Slot.find({
      doctor: doctor._id,
      startsAt: { $gte: start, $lt: end, $gt: new Date() },
    }).select("_id"),
  ]);
  const matchingSchedules = schedules.filter((schedule) =>
    date >= schedule.fromDate.toISOString().slice(0, 10)
      && date <= schedule.toDate.toISOString().slice(0, 10)
      && schedule.days.includes(dateDay));
  if (!matchingSchedules.length && !slots.length)
    return res.status(400).json({ message: "There are no scheduled slots for this date" });

  const slotIds = slots.map((slot) => slot._id);
  const activeAppointments = await Appointment.find({
    slot: { $in: slotIds },
    status: { $in: ["pending", "accepted"] },
  }).populate("user", "name email").populate("slot", "startsAt");

  await Promise.all([
    Doctor.updateOne({ _id: doctor._id }, { $addToSet: { unavailableDates: date } }),
    DoctorSchedule.updateMany(
      { _id: { $in: matchingSchedules.map((schedule) => schedule._id) } },
      { $addToSet: { unavailableDates: date } },
    ),
    Slot.updateMany({ _id: { $in: slotIds } }, { $set: { isUnavailable: true, isBooked: false } }),
    Appointment.updateMany(
      { slot: { $in: slotIds }, status: { $in: ["pending", "accepted"] } },
      { $set: { status: "cancelled" } },
    ),
  ]);

  const emailResults = await notifyAppointments(activeAppointments, (details) =>
    sendUnavailableDayEmail({ ...details, doctorName: doctor.name }));
  res.json({
    message: "Doctor marked unavailable for this date.",
    cancelledBookings: activeAppointments.length,
    emailsSent: emailResults.sent,
    emailFailures: emailResults.failed,
  });
};

export const restoreDoctorDateAvailability = async (req, res) => {
  const { date } = req.params;
  const validDate = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
    && !Number.isNaN(Date.parse(`${date}T00:00:00Z`))
    && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
  if (!validDate) return res.status(400).json({ message: "Choose a valid date to make available" });

  const dateParts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date()).reduce((parts, part) => {
    parts[part.type] = part.value;
    return parts;
  }, {});
  const today = `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
  if (date < today) return res.status(400).json({ message: "Past dates cannot be made available" });

  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) return res.status(404).json({ message: "Doctor not found" });
  const start = new Date(`${date}T00:00:00+05:30`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  const [schedules, slots] = await Promise.all([
    DoctorSchedule.find({ doctor: doctor._id }),
    Slot.find({
      doctor: doctor._id,
      startsAt: { $gte: start, $lt: end, $gt: new Date() },
    }).select("_id isUnavailable"),
  ]);
  const markedSchedules = schedules.filter((schedule) => schedule.unavailableDates.includes(date));
  const unavailableSlots = slots.filter((slot) => slot.isUnavailable);
  if (!doctor.unavailableDates.includes(date) && !markedSchedules.length && !unavailableSlots.length)
    return res.status(409).json({ message: "Doctor is already available for this date" });

  await Promise.all([
    Doctor.updateOne({ _id: doctor._id }, { $pull: { unavailableDates: date } }),
    DoctorSchedule.updateMany(
      { doctor: doctor._id, unavailableDates: date },
      { $pull: { unavailableDates: date } },
    ),
    Slot.updateMany(
      { _id: { $in: unavailableSlots.map((slot) => slot._id) } },
      { $set: { isUnavailable: false } },
    ),
  ]);

  res.json({
    message: "Doctor is available again for this date.",
    updatedSlots: unavailableSlots.length,
    cancelledBookingsRemainCancelled: true,
  });
};
