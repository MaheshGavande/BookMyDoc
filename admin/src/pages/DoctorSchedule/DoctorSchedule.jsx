import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../../config/api";
import { btn, card, dangerGhost, neutralGhost, successBtn, tealBtn } from "../../components/ui";

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
const dayFormat = new Intl.DateTimeFormat("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});
const timeFormat = new Intl.DateTimeFormat("en-IN", { timeStyle: "short", timeZone: "Asia/Kolkata" });
const indiaDateKey = (date) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
};

export default function DoctorSchedule() {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [editingDoctor, setEditingDoctor] = useState(false);
  const [savingDoctor, setSavingDoctor] = useState(false);
  const [doctorEditError, setDoctorEditError] = useState("");
  const [expandedDate, setExpandedDate] = useState(null);
  const [savingUnavailableDate, setSavingUnavailableDate] = useState(null);
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let active = true;
    api(`/admin/doctors/${doctorId}/schedules`).then((result) => {
      if (active) setData(result);
    }).catch((loadError) => {
      if (active) setError(loadError.message);
    });
    return () => { active = false; };
  }, [doctorId]);

  function close() {
    navigate("/", { replace: true });
  }

  async function saveDoctor(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setSavingDoctor(true);
    setDoctorEditError("");
    try {
      const updatedDoctor = await api(`/admin/doctors/${doctorId}`, "PATCH", {
        ...values,
        age: Number(values.age),
      });
      setData((current) => ({ ...current, doctor: updatedDoctor }));
      setEditingDoctor(false);
      setActionMessage("Doctor profile updated.");
    } catch (saveError) {
      setDoctorEditError(saveError.message);
    } finally {
      setSavingDoctor(false);
    }
  }

  async function toggleDateAvailability(date, isUnavailable) {
    const confirmation = isUnavailable
      ? `Make the doctor available again on ${date}? Cancelled appointments will stay cancelled.`
      : `Mark the doctor unavailable on ${date}? Future bookings for that day will be cancelled and patients will be emailed.`;
    if (!window.confirm(confirmation)) return;
    setSavingUnavailableDate(date);
    setActionError("");
    setActionMessage("");
    try {
      const method = isUnavailable ? "DELETE" : "POST";
      const result = await api(`/admin/doctors/${doctorId}/dates/${date}/unavailable`, method);
      setActionMessage(isUnavailable
        ? `${result.updatedSlots} future slot(s) are available again. Cancelled appointments remain cancelled.`
        : `${result.cancelledBookings} booking(s) cancelled; ${result.emailsSent} email(s) sent.${result.emailFailures ? ` ${result.emailFailures} email(s) failed.` : ""}`);
      const refreshed = await api(`/admin/doctors/${doctorId}/schedules`);
      setData(refreshed);
    } catch (saveError) {
      setActionError(saveError.message);
    } finally {
      setSavingUnavailableDate(null);
    }
  }

  if (error) {
    return (
      <section className={`${card} space-y-4`}>
        <p role="alert" className="text-rose-700">{error}</p>
        <button className={neutralGhost} onClick={close}>Close and return to dashboard</button>
      </section>
    );
  }
  if (!data) return <p className="p-6">Loading doctor details…</p>;

  const { doctor, schedules, slots } = data;
  const unavailableDates = new Set(doctor.unavailableDates || []);
  const slotsByDate = new Map();
  slots.forEach((slot) => {
    const date = indiaDateKey(new Date(slot.startsAt));
    if (!slotsByDate.has(date)) slotsByDate.set(date, []);
    slotsByDate.get(date).push(slot);
  });
  const dayGroups = [...slotsByDate.entries()];
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold uppercase tracking-wider text-[#1565C0]">Doctor information</p>
          <h1 className="mt-1 text-3xl font-bold">{doctor.name}</h1>
        </div>
        <button className={neutralGhost} onClick={close}>Close and return to dashboard</button>
      </header>

      <section className={`${card} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Profile</h2>
          <button
            type="button"
            className={tealBtn}
            onClick={() => { setDoctorEditError(""); setEditingDoctor(true); }}
          >
            Edit doctor
          </button>
        </div>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div><dt className="text-sm text-slate-500">Specialty</dt><dd className="font-semibold text-[#1565C0]">{doctor.specialty}</dd></div>
          <div><dt className="text-sm text-slate-500">Education</dt><dd className="font-semibold">{doctor.education}</dd></div>
          <div><dt className="text-sm text-slate-500">Age</dt><dd className="font-semibold">{doctor.age}</dd></div>
          <div><dt className="text-sm text-slate-500">Email</dt><dd className="break-all font-semibold">{doctor.email}</dd></div>
          <div><dt className="text-sm text-slate-500">Phone</dt><dd className="font-semibold">{doctor.phone}</dd></div>
        </dl>
      </section>

      {actionMessage && <p role="status" className="text-sm text-[#2E7D32]">{actionMessage}</p>}
      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}

      <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold">Schedule ranges</h2>
          <p className="mt-1 text-slate-600">These are the configured date ranges and weekly working hours.</p>
        </div>
        {schedules.length === 0
          ? <p className={`${card} text-slate-600`}>No saved schedule details yet. Upcoming slots are still grouped by date below, where you can view the times or mark a day unavailable.</p>
          : schedules.map((schedule) => (
            <article key={schedule._id} className={`${card} space-y-3`}>
              <h3 className="text-lg font-bold">
                {dateFormat.format(new Date(schedule.fromDate))} – {dateFormat.format(new Date(schedule.toDate))}
              </h3>
              <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="text-sm text-slate-500">Days</dt>
                  <dd className="font-medium">{schedule.days.map((day) => weekdays[day]).join(", ")}</dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">Daily hours</dt>
                  <dd className="font-medium">{schedule.startTime} – {schedule.endTime}</dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-500">Appointment length</dt>
                  <dd className="font-medium">{schedule.minutes} minutes</dd>
                </div>
              </dl>
              {schedule.unavailableDates?.length > 0 && (
                <p className="text-sm text-amber-800">
                  Unavailable dates: {schedule.unavailableDates.map((date) => dateFormat.format(new Date(`${date}T00:00:00Z`))).join(", ")}
                </p>
              )}
            </article>
          ))}
      </section>

      {doctor.unavailableDates?.length > 0 && schedules.length > 0 && (
        <p className={`${card} text-sm text-slate-600`}>
          This doctor is marked unavailable on: {doctor.unavailableDates.map((date) => dateFormat.format(new Date(`${date}T00:00:00Z`))).join(", ")}.
        </p>
      )}

      <section className="space-y-3">
        <div>
          <h2 className="text-2xl font-bold">Upcoming days ({dayGroups.length})</h2>
          <p className="mt-1 text-slate-600">Open a day to see its slots, or mark the doctor unavailable for that date.</p>
        </div>
        {dayGroups.length === 0
          ? <p className={`${card} text-slate-600`}>No future slots are currently scheduled.</p>
          : <div className="grid items-start gap-3 sm:grid-cols-2">
            {dayGroups.map(([date, daySlots]) => {
              const isUnavailable = unavailableDates.has(date) || daySlots.some((slot) => slot.isUnavailable);
              const availableCount = daySlots.filter((slot) => !slot.isBooked && !slot.isUnavailable).length;
              const bookedCount = daySlots.filter((slot) => slot.isBooked).length;
              return (
                <article key={date} className={`${card} space-y-3`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold">{dayFormat.format(new Date(`${date}T00:00:00+05:30`))}</h3>
                      <p className="text-sm text-slate-600">{availableCount} available · {bookedCount} booked · {daySlots.length} total</p>
                    </div>
                    {isUnavailable && <span className="rounded-full bg-rose-100 px-3 py-1 text-sm font-semibold text-rose-800">Doctor unavailable</span>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={btn}
                      onClick={() => setExpandedDate(expandedDate === date ? null : date)}
                    >
                      {expandedDate === date ? "Hide slots" : "See available slots"}
                    </button>
                    <button
                      type="button"
                      className={isUnavailable ? successBtn : dangerGhost}
                      disabled={savingUnavailableDate !== null}
                      onClick={() => toggleDateAvailability(date, isUnavailable)}
                    >
                      {savingUnavailableDate === date
                        ? "Updating…"
                        : isUnavailable ? "Make available" : "Make unavailable"}
                    </button>
                  </div>
                  {expandedDate === date && (
                    <div className="space-y-2 border-t border-slate-200 pt-3">
                      {daySlots.map((slot) => (
                        <div key={slot._id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2">
                          <time className="font-medium">{timeFormat.format(new Date(slot.startsAt))}</time>
                          <span className={`rounded-full px-2 py-1 text-xs font-semibold ${slot.isUnavailable ? "bg-rose-100 text-rose-800" : slot.isBooked ? "bg-amber-100 text-amber-800" : "bg-[#E8F5E9] text-[#2E7D32]"}`}>
                            {slot.isUnavailable ? "Unavailable" : slot.isBooked ? "Booked" : "Available"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>}
      </section>

      {editingDoctor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/65 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !savingDoctor) setEditingDoctor(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-doctor-title"
            className="my-auto w-full max-w-2xl rounded-2xl border border-[#D6E4F0] bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="font-semibold uppercase tracking-wider text-[#1565C0]">Clinic team</p>
                <h2 id="edit-doctor-title" className="mt-1 text-2xl font-bold">Edit doctor profile</h2>
                <p className="mt-1 text-slate-600">{doctor.name}</p>
              </div>
              <button
                type="button"
                className={neutralGhost}
                onClick={() => setEditingDoctor(false)}
                disabled={savingDoctor}
                aria-label="Close edit doctor form"
              >
                Close
              </button>
            </div>
            <form onSubmit={saveDoctor} className="grid gap-4 sm:grid-cols-2">
              {[
                { name: "name", label: "Name", type: "text" },
                { name: "specialty", label: "Specialty", type: "text" },
                { name: "education", label: "Education", type: "text" },
                { name: "age", label: "Age", type: "number", min: 21, max: 100 },
                { name: "email", label: "Email", type: "email" },
                { name: "phone", label: "Phone", type: "tel" },
              ].map(({ name, label, type, min, max }) => (
                <label key={name} className="space-y-1 text-sm font-semibold">
                  <span>{label}</span>
                  <input
                    className="w-full rounded-lg border border-[#D6E4F0] bg-white px-3 py-2 focus:border-[#1565C0] focus:outline-none focus:ring-2 focus:ring-[#1565C0]"
                    name={name}
                    type={type}
                    defaultValue={doctor[name]}
                    min={min}
                    max={max}
                    required
                  />
                </label>
              ))}
              {doctorEditError && <p role="alert" className="text-sm text-rose-700 sm:col-span-2">{doctorEditError}</p>}
              <div className="flex justify-end gap-2 sm:col-span-2">
                <button type="button" className={neutralGhost} onClick={() => setEditingDoctor(false)} disabled={savingDoctor}>Cancel</button>
                <button className={btn} disabled={savingDoctor}>{savingDoctor ? "Saving…" : "Save changes"}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      <button className={neutralGhost} onClick={close}>Close and return to dashboard</button>
    </div>
  );
}
