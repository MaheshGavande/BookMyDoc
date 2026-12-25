import { useEffect, useState } from "react";
import { api, when } from "../../config/api";
import { card, btn, ghost, statusStyles } from "../ui";

export default function AppointmentList() {
  const [items, setItems] = useState();
  const load = () => api("/appointment/admin").then(setItems).catch((e) => alert(e.message));
  useEffect(() => { load(); }, []);
  async function decide(id, status) {
    try { await api(`/appointment/admin/${id}`, "PATCH", { status }); } catch (e) { alert(e.message); }
    load();
  }
  const doctors = items?.reduce((groups, appointment) => {
    const doctor = appointment.slot?.doctor;
    const id = doctor?._id || "unknown";
    if (!groups[id]) groups[id] = { doctor, appointments: [] };
    groups[id].appointments.push(appointment);
    return groups;
  }, {});

  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold">Appointments</h1>
      {!items && <p>Loading…</p>}
      {items?.length === 0 && <p>No requests yet.</p>}
      {doctors && Object.entries(doctors).map(([id, group]) => {
        const doctor = group.doctor || {};
        return (
          <article key={id} className={`${card} space-y-4`}>
            <header className="flex flex-wrap items-center gap-4 border-b border-slate-200 pb-4">
              <span className="grid size-16 place-items-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-950">{doctor.name?.[0]?.toUpperCase() || "?"}</span>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold">{doctor.name || "Doctor information unavailable"}</h2>
                <p className="text-slate-600">{doctor.specialty}{doctor.education ? ` · ${doctor.education}` : ""}</p>
                {(doctor.email || doctor.phone) && <p className="text-sm text-slate-500">{[doctor.email, doctor.phone].filter(Boolean).join(" · ")}</p>}
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-950">
                {group.appointments.length} {group.appointments.length === 1 ? "request" : "requests"}
              </span>
            </header>
            <div className="space-y-3">
              {group.appointments.map((appointment) => (
                <div key={appointment._id} className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold">{appointment.user?.name || "Patient"}</h3>
                    <p className="text-sm text-slate-600">{appointment.user?.email} · {when(appointment.slot.startsAt)}</p>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-sm font-semibold capitalize ${statusStyles[appointment.status]}`}>{appointment.status}</span>
                  {appointment.status === "pending" && <>
                    <button className={btn} onClick={() => decide(appointment._id, "accepted")}>Accept</button>
                    <button className={ghost} onClick={() => decide(appointment._id, "rejected")}>Reject</button>
                  </>}
                </div>
              ))}
            </div>
          </article>
        );
      })}
    </section>
  );
}
