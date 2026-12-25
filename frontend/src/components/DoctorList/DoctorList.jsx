import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../config/api";
import { input, btn, ghost } from "../ui";
import SlotDayList from "../SlotDayList/SlotDayList";

function DoctorCard({ doctor, onRequireAuth }) {
  const [slots, setSlots] = useState(null);
  const navigate = useNavigate();
  const load = () => api(`/doctor/${doctor._id}/slots`).then(setSlots).catch((e) => alert(e.message));
  async function request(slotId) {
    if (!await onRequireAuth("/doctors")) return;
    try { await api("/appointment", "POST", { slotId }); navigate("/my-appointments"); }
    catch (e) { alert(e.message); load(); }
  }
  return (
    <article className="border-t border-stone-300 py-6 first:border-t-0">
      <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div className="flex min-w-0 items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-950" aria-hidden="true">
            {doctor.name.replace(/^dr\.?\s+/i, "").slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h2 className="text-xl font-semibold leading-snug text-slate-900">{doctor.name}</h2>
            <p className="mt-1 font-medium text-emerald-900">{doctor.specialty}</p>
            <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Education</dt>
                <dd className="mt-0.5 text-slate-800">{doctor.education}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Age</dt>
                <dd className="mt-0.5 text-slate-800">{doctor.age}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-slate-500">Email</dt>
                <dd className="mt-0.5 break-all text-slate-800">{doctor.email}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Phone</dt>
                <dd className="mt-0.5 text-slate-800">{doctor.phone}</dd>
              </div>
            </dl>
          </div>
        </div>
        <button
          type="button"
          className={`${btn} min-h-11 rounded-md bg-[#176b67] px-4 text-sm hover:bg-[#125955] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b67] sm:mt-1`}
          onClick={() => (slots ? setSlots(null) : load())}
        >
          {slots ? "Hide times" : "View times"}
        </button>
      </div>
      {slots && (
        <div className="mt-6 border-t border-stone-200 pt-5">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">Available appointment times</h3>
          <SlotDayList slots={slots} onSelect={request} />
        </div>
      )}
    </article>
  );
}

export default function DoctorList({ onRequireAuth }) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState();
  useEffect(() => {
    let live = true;
    api(`/doctor?q=${encodeURIComponent(q)}&page=${page}`).then((d) => live && setData(d)).catch((e) => alert(e.message));
    return () => { live = false; };
  }, [q, page]);
  return (
    <section className="space-y-6">
      <header className="border-b border-stone-300 pb-5">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-900">Care team</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">Find a doctor</h1>
        <p className="mt-2 max-w-2xl text-slate-600">Browse doctor profiles and check appointment times by day.</p>
      </header>

      <div className="max-w-xl">
        <label htmlFor="doctor-search" className="mb-1.5 block text-sm font-medium text-slate-800">Search by name or specialty</label>
        <input
          id="doctor-search"
          className={`${input} min-h-11 rounded-md border-stone-300 focus:border-[#176b67] focus:ring-[#176b67]/20`}
          placeholder="For example, cardiology"
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
        />
      </div>

      {!data && <p role="status" className="py-5 text-sm text-slate-600">Loading doctor profiles…</p>}
      {data?.items.length === 0 && (
        <p className="border-y border-stone-300 py-8 text-slate-600">No doctors match that search. Try a different name or specialty.</p>
      )}
      {data?.items.length > 0 && (
        <div className="border-b border-stone-300">
          {data.items.map((doctor) => (
            <DoctorCard key={doctor._id} doctor={doctor} onRequireAuth={onRequireAuth} />
          ))}
        </div>
      )}
      {data?.pages > 1 && (
        <nav aria-label="Doctor pages" className="flex flex-wrap items-center gap-3 border-t border-stone-200 pt-4">
          <button type="button" className={`${ghost} min-h-10 rounded-md`} disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="text-sm text-slate-600">Page {page} of {data.pages}</span>
          <button type="button" className={`${ghost} min-h-10 rounded-md`} disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      )}
    </section>
  );
}
