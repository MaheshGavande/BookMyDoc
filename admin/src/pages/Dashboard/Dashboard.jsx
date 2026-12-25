import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Login from "../Login/Login";
import { api } from "../../config/api";
import RecurringSlots from "../../components/RecurringSlots/RecurringSlots";
import { btn, card, ghost } from "../../components/ui";

const metrics = [
  { key: "totalDoctors", label: "Total doctors", detail: "Doctors in the clinic" },
  { key: "availableDoctors", label: "Available doctors", detail: "Doctors with future open times" },
  { key: "totalBookings", label: "Total bookings", detail: "All appointment requests" },
];

export default function Dashboard({ user, stats, statsLoading, statsError, sessionError, onLogin, onStatsRefresh }) {
  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(false);
  const [doctorsError, setDoctorsError] = useState("");
  const [scheduleDoctor, setScheduleDoctor] = useState(null);
  const [scheduleNotice, setScheduleNotice] = useState("");
  const [doctorActionError, setDoctorActionError] = useState("");
  const [deletingDoctorId, setDeletingDoctorId] = useState(null);

  useEffect(() => {
    if (!user) {
      setDoctors([]);
      return undefined;
    }
    let active = true;
    setDoctorsLoading(true);
    setDoctorsError("");
    api("/admin/doctors").then((items) => {
      if (active) setDoctors(items);
    }).catch((error) => {
      if (active) setDoctorsError(error.message);
    }).finally(() => {
      if (active) setDoctorsLoading(false);
    });
    return () => { active = false; };
  }, [user]);

  async function removeDoctor(doctor) {
    if (!window.confirm(`Delete ${doctor.name} and all of their schedules and appointment records? Patients with pending or accepted bookings will be emailed.`)) return;
    setDeletingDoctorId(doctor._id);
    setDoctorActionError("");
    setScheduleNotice("");
    try {
      const result = await api(`/admin/doctors/${doctor._id}`, "DELETE");
      setDoctors((current) => current.filter((item) => item._id !== doctor._id));
      onStatsRefresh();
      const emailWarning = result.emailFailures
        ? ` ${result.emailFailures} cancellation email(s) could not be sent.`
        : "";
      setScheduleNotice(`${doctor.name} deleted with ${result.deletedSlots} time slot(s) and ${result.deletedAppointments} related booking record(s); ${result.emailsSent} cancellation email(s) sent.${emailWarning}`);
    } catch (error) {
      setDoctorActionError(error.message);
    } finally {
      setDeletingDoctorId(null);
    }
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-semibold uppercase tracking-wider text-emerald-800">Clinic administration</p>
          <h1 className="mt-1 text-3xl font-bold">Dashboard</h1>
          <p className="mt-2 text-slate-600">
            {user ? `Welcome, ${user.name}. Here is the clinic overview.` : "Sign in to manage doctors and appointment requests."}
          </p>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        {metrics.map((metric) => (
          <article key={metric.key} className={`${card} border-t-4 border-t-emerald-800`}>
            <p className="font-semibold text-slate-600">{metric.label}</p>
            <p className="mt-2 text-4xl font-bold text-slate-900">
              {!user ? 0 : statsLoading ? "…" : statsError ? "—" : stats?.[metric.key] ?? 0}
            </p>
            <p className="mt-1 text-sm text-slate-500">{metric.detail}</p>
          </article>
        ))}
      </section>

      {statsError && <p role="alert" className="text-rose-700">{statsError}</p>}
      {sessionError && <p role="alert" className="text-rose-700">{sessionError}</p>}

      {user ? (
        <>
          <section className="grid gap-4 md:grid-cols-2">
            <Link to="/doctors" className={`${card} transition hover:border-emerald-600`}>
              <h2 className="text-xl font-bold">Add a doctor</h2>
              <p className="mt-2 text-slate-600">Create a doctor profile for the clinic.</p>
              <span className="mt-4 inline-block font-semibold text-emerald-800">Open doctor form →</span>
            </Link>
            <Link to="/appointments" className={`${card} transition hover:border-emerald-600`}>
              <h2 className="text-xl font-bold">Appointment requests</h2>
              <p className="mt-2 text-slate-600">Review requests by doctor and accept or reject pending bookings.</p>
              <span className="mt-4 inline-block font-semibold text-emerald-800">Review requests →</span>
            </Link>
          </section>

          <section className="space-y-4">
            <header className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-semibold uppercase tracking-wider text-emerald-800">Clinic team</p>
                <h2 className="mt-1 text-2xl font-bold">Doctors</h2>
              </div>
              <Link to="/doctors" className={btn}>Add doctor</Link>
            </header>
            {doctorsLoading && <p>Loading doctors…</p>}
            {doctorsError && <p role="alert" className="text-rose-700">{doctorsError}</p>}
            {doctorActionError && <p role="alert" className="text-rose-700">{doctorActionError}</p>}
            {!doctorsLoading && !doctorsError && doctors.length === 0 && (
              <p className={`${card} text-slate-600`}>No doctors have been added yet.</p>
            )}
            <div className="grid gap-4 lg:grid-cols-2">
              {doctors.map((doctor) => (
                <article key={doctor._id} className={`${card} space-y-4`}>
                  <header className="flex items-start gap-3">
                    <span className="grid size-14 shrink-0 place-items-center rounded-full bg-emerald-100 text-xl font-bold text-emerald-950">
                      {doctor.name?.replace(/^dr\.?\s+/i, "")[0]?.toUpperCase() || "?"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-bold">{doctor.name}</h3>
                      <p className="font-medium text-emerald-900">{doctor.specialty}</p>
                    </div>
                    <Link
                      to={`/doctors/${doctor._id}/schedules`}
                      className="grid size-10 shrink-0 place-items-center rounded-full border border-emerald-800 p-0 text-emerald-900 transition hover:bg-emerald-50"
                      aria-label={`View ${doctor.name}'s profile and schedule`}
                      title="View doctor details and schedule"
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-5">
                        <path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z" strokeLinejoin="round" />
                        <circle cx="12" cy="12" r="2.5" />
                      </svg>
                    </Link>
                    <button className={ghost} onClick={() => setScheduleDoctor(doctor)}>Add time</button>
                    <button className={`${ghost} border-rose-700 text-rose-700`} disabled={deletingDoctorId === doctor._id} onClick={() => removeDoctor(doctor)}>
                      {deletingDoctorId === doctor._id ? "Deleting…" : "Delete"}
                    </button>
                  </header>
                  <dl className="grid gap-x-4 gap-y-2 border-t border-slate-200 pt-3 text-sm sm:grid-cols-2">
                    <div><dt className="text-slate-500">Education</dt><dd className="font-medium">{doctor.education}</dd></div>
                    <div><dt className="text-slate-500">Age</dt><dd className="font-medium">{doctor.age}</dd></div>
                    <div><dt className="text-slate-500">Email</dt><dd className="break-all font-medium">{doctor.email}</dd></div>
                    <div><dt className="text-slate-500">Phone</dt><dd className="font-medium">{doctor.phone}</dd></div>
                  </dl>
                </article>
              ))}
            </div>
            {scheduleNotice && <p role="status" className="text-sm text-emerald-700">{scheduleNotice}</p>}
          </section>
          {scheduleDoctor && <RecurringSlots
            doctor={scheduleDoctor}
            onClose={() => setScheduleDoctor(null)}
            onSaved={(added) => {
              setScheduleDoctor(null);
              setScheduleNotice(`${added} new appointment ${added === 1 ? "time" : "times"} added for ${scheduleDoctor.name}.`);
            }}
          />}
        </>
      ) : (
        <section className="grid items-start gap-6 rounded-2xl bg-slate-100 p-5 md:grid-cols-2 md:p-8">
          <div className="space-y-3">
            <h2 className="text-2xl font-bold">Admin sign in</h2>
            <p className="text-slate-600">Log in to view live clinic numbers and open the admin tools.</p>
          </div>
          <div>
            <Login mode="login" role="admin" onLogin={onLogin} />
          </div>
        </section>
      )}
    </div>
  );
}
