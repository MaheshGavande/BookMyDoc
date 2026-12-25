import Appointment from "../models/appointment.model.js";
import Slot from "../models/slot.model.js";

const list = (filter) => Appointment.find(filter).sort("-createdAt")
  .populate("user", "name email").populate({
    path: "slot",
    populate: { path: "doctor", select: "name specialty education age email phone" },
  });
const change = async (res, filter, status) => {
  const item = await Appointment.findOneAndUpdate(filter, { status }, { returnDocument: "after" });
  if (!item) return res.status(409).json({ message: "This request has already changed. Refresh the page." });
  if (status !== "accepted") await Slot.updateOne({ _id: item.slot }, { isBooked: false });
  res.json(item);
};

export const requestAppointment = async (req, res) => {
  const slot = await Slot.findOneAndUpdate(
    { _id: String(req.body.slotId), isBooked: false, isUnavailable: { $ne: true }, startsAt: { $gt: new Date() } },
    { isBooked: true }, { returnDocument: "after" });
  if (!slot) return res.status(409).json({ message: "That time was just taken. Pick another." });
  try {
    res.status(201).json(await Appointment.create({ user: req.user.id, slot: slot.id }));
  } catch (error) {
    await Slot.updateOne({ _id: slot.id }, { isBooked: false });
    throw error;
  }
};
export const myAppointments = async (req, res) => res.json(await list({ user: req.user.id }));
export const allAppointments = async (req, res) => res.json(await list({}));
export const cancelAppointment = (req, res) =>
  change(res, { _id: req.params.id, user: req.user.id, status: "pending" }, "cancelled");

export const rescheduleAppointment = async (req, res) => {
  const appointment = await Appointment.findOne({
    _id: req.params.id,
    user: req.user.id,
    status: { $in: ["pending", "accepted"] },
  });
  if (!appointment) return res.status(404).json({ message: "Only pending or accepted bookings can be rescheduled" });
  if (String(appointment.slot) === String(req.body.slotId))
    return res.status(400).json({ message: "Choose a different appointment time" });

  const nextSlot = await Slot.findOneAndUpdate(
    { _id: String(req.body.slotId), isBooked: false, startsAt: { $gt: new Date() } },
    { isBooked: true },
    { returnDocument: "after" },
  );
  if (!nextSlot) return res.status(409).json({ message: "That time is no longer available. Choose another." });

  const previousSlot = appointment.slot;
  const updated = await Appointment.findOneAndUpdate(
    {
      _id: appointment._id,
      user: req.user.id,
      slot: previousSlot,
      status: { $in: ["pending", "accepted"] },
    },
    { slot: nextSlot._id, status: "pending" },
    { returnDocument: "after" },
  );
  if (!updated) {
    await Slot.updateOne({ _id: nextSlot._id }, { isBooked: false });
    return res.status(409).json({ message: "This booking changed. Refresh and try again." });
  }

  await Slot.updateOne({ _id: previousSlot }, { isBooked: false });
  res.json(updated);
};
export const decideAppointment = (req, res) => {
  if (!["accepted", "rejected"].includes(req.body.status)) return res.status(400).json({ message: "Invalid status" });
  return change(res, { _id: req.params.id, status: "pending" }, req.body.status);
};
