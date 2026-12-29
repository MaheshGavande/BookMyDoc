import { useEffect, useState } from "react";
import { api } from "../../config/api";
import { input, btn, ghost, neutralGhost } from "../ui";

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const localDateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export default function RecurringSlots({ doctor, onClose, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [busy, onClose]);

  async function submit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const selectedDays = formData.getAll("day").map(Number);
    const step = Number(formData.get("minutes"));
    const from = String(formData.get("from"));
    const to = String(formData.get("to"));
    const [startHour, startMinute] = String(formData.get("start")).split(":").map(Number);
    const [endHour, endMinute] = String(formData.get("end")).split(":").map(Number);
    const startMinutes = startHour * 60 + startMinute;
    const endMinutes = endHour * 60 + endMinute;

    setError("");
    if (!selectedDays.length) {
      setError("Select at least one weekday.");
      return;
    }
    if (!from || !to || from > to) {
      setError("Choose a valid date range.");
      return;
    }
    if (endMinutes <= startMinutes) {
      setError("The end time must be after the start time.");
      return;
    }

    const times = [];
    const unavailableDates = new Set(doctor.unavailableDates || []);
    const firstDate = new Date(`${from}T00:00:00`);
    const lastDate = new Date(`${to}T23:59:59`);
    for (const date = new Date(firstDate); date <= lastDate; date.setDate(date.getDate() + 1)) {
      if (!selectedDays.includes(date.getDay())) continue;
      if (unavailableDates.has(localDateKey(date))) continue;
      for (let minute = startMinutes; minute + step <= endMinutes; minute += step) {
        times.push(new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, minute).toISOString());
        if (times.length > 500) break;
      }
      if (times.length > 500) break;
    }

    if (!times.length) {
      setError("This schedule creates no future appointment times. Check the dates and hours.");
      return;
    }
    if (times.length > 500) {
      setError("This schedule creates more than 500 times. Shorten the date range or choose fewer weekdays.");
      return;
    }

    setBusy(true);
    try {
      const { added } = await api(`/doctor/${doctor._id}/slots`, "POST", {
        times,
        schedule: {
          from,
          to,
          days: selectedDays,
          start: String(formData.get("start")),
          end: String(formData.get("end")),
          minutes: step,
        },
      });
      onSaved(added);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setBusy(false);
    }
  }

  const field = (name, label, type, extra = {}) => (
    <label className="space-y-1 text-sm font-semibold">
      <span>{label}</span>
      <input className={input} name={name} type={type} required {...extra} />
    </label>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/65 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="schedule-title"
        className="my-auto w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="font-semibold uppercase tracking-wider text-[#1565C0]">Doctor availability</p>
            <h2 id="schedule-title" className="mt-1 text-2xl font-bold">Add appointment times</h2>
            <p className="mt-1 text-slate-600">{doctor.name} · <span className="text-[#1565C0]">{doctor.specialty}</span></p>
          </div>
          <button type="button" className={neutralGhost} onClick={onClose} disabled={busy} aria-label="Close schedule form">Close</button>
        </div>

        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            {field("from", "Start date", "date", { min: new Date().toISOString().slice(0, 10) })}
            {field("to", "End date", "date", { min: new Date().toISOString().slice(0, 10) })}
            {field("start", "Daily start time", "time")}
            {field("end", "Daily end time", "time")}
            {field("minutes", "Minutes per appointment", "number", { min: 10, max: 240, defaultValue: 30 })}
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Repeat on</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {days.map((day, index) => (
                <label key={day} className="flex items-center gap-1.5">
                  <input type="checkbox" name="day" value={index} defaultChecked={index > 0 && index < 6} />
                  {day}
                </label>
              ))}
            </div>
          </fieldset>
          {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className={ghost} onClick={onClose} disabled={busy}>Done</button>
            <button className={btn} disabled={busy}>{busy ? "Adding times…" : "Add times"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
