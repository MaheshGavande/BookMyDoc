import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, when } from "../../config/api";
import { btn, card, dangerGhost, ghost, statusStyles } from "../ui";
import SlotDayList, { indiaDateKey } from "../SlotDayList/SlotDayList";

function AppointmentCard({ appointment, onReload }) {
  const [slots, setSlots] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [saving, setSaving] = useState(false);
  const canReschedule = ["pending", "accepted"].includes(appointment.status);

  async function toggleReschedule() {
    if (slots) {
      setSlots(null);
      return;
    }
    setLoadingSlots(true);
    try {
      const available = await api(`/doctor/${appointment.slot.doctor._id}/slots`);
      const bookedDay = indiaDateKey(new Date(appointment.slot.startsAt));
      setSlots(available.filter((slot) => !slot.isBooked && indiaDateKey(new Date(slot.startsAt)) !== bookedDay));
    } catch (error) {
      alert(error.message);
    } finally {
      setLoadingSlots(false);
    }
  }

  async function reschedule(slotId) {
    setSaving(true);
    try {
      await api(`/appointment/${appointment._id}/reschedule`, "PATCH", { slotId });
      setSlots(null);
      await onReload();
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function cancel() {
    try {
      await api(`/appointment/${appointment._id}/cancel`, "PATCH");
      await onReload();
    } catch (error) {
      alert(error.message);
    }
  }

  return (
    <article className={`${card} space-y-3`}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="font-bold">{appointment.slot.doctor.name}</h2>
          <p className="text-sm text-slate-500">{appointment.slot.doctor.specialty}, {when(appointment.slot.startsAt)}</p>
        </div>
        <span className={`rounded-full border px-3 py-1 text-sm font-semibold capitalize ${statusStyles[appointment.status]}`}>{appointment.status}</span>
        {appointment.status === "pending" && <button className={dangerGhost} onClick={cancel}>Cancel request</button>}
        {canReschedule && <button className={ghost} disabled={loadingSlots || saving} onClick={toggleReschedule}>
          {loadingSlots ? "Loading times…" : slots ? "Close times" : "Reschedule"}
        </button>}
      </div>
      {appointment.status === "accepted" && <p className="text-sm text-slate-600">Accepted bookings cannot be cancelled. Rescheduling sends the new time for approval.</p>}
      {slots && (
        <div className="space-y-2 border-t border-[#D6E4F0] pt-3">
          <p className="text-sm font-semibold">Choose an available time on another day:</p>
          <SlotDayList
            slots={slots}
            onSelect={reschedule}
            disabled={saving}
            emptyMessage="No other-day times are currently available for this doctor."
          />
        </div>
      )}
    </article>
  );
}

export default function MyAppointment() {
  const [items, setItems] = useState();
  async function load() {
    try {
      setItems(await api("/appointment"));
    } catch (error) {
      alert(error.message);
    }
  }
  useEffect(() => { load(); }, []);
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">My appointments</h1>
        <Link to="/doctors" className={btn}>Book appointment</Link>
      </div>
      {!items && <p>Loading…</p>}
      {items?.length === 0 && <p>No requests yet. Book an appointment to get started.</p>}
      {items?.map((appointment) => <AppointmentCard key={appointment._id} appointment={appointment} onReload={load} />)}
    </section>
  );
}
