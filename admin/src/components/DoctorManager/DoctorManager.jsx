import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../config/api";
import { input, btn, card } from "../ui";

export default function DoctorManager() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  async function add(e) {
    e.preventDefault();
    const form = e.target;
    const body = Object.fromEntries(new FormData(form));
    setBusy(true);
    setMessage("");
    try {
      await api("/doctor", "POST", body);
      form.reset();
      navigate("/");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <header>
        <p className="font-semibold uppercase tracking-wider text-emerald-800">Clinic team</p>
        <h1 className="mt-1 text-3xl font-bold">Add a doctor</h1>
        <p className="mt-2 text-slate-600">Enter the doctor's profile details. You can set availability from their card on the dashboard.</p>
      </header>
      <form onSubmit={add} className={`${card} grid gap-4 sm:grid-cols-2`}>
          {["name", "specialty", "education", "age", "email", "phone"].map((f) => (
            <label key={f} className="space-y-1 text-sm font-semibold">
              <span>{f[0].toUpperCase() + f.slice(1)}</span>
              <input name={f} aria-label={f} placeholder={f[0].toUpperCase() + f.slice(1)} className={input} required type={f === "age" ? "number" : f === "email" ? "email" : "text"} min={f === "age" ? 21 : undefined} max={f === "age" ? 100 : undefined} />
            </label>
          ))}
        {message && <p role="alert" className="text-sm text-rose-700 sm:col-span-2">{message}</p>}
        <button className={`${btn} sm:col-span-2`} disabled={busy}>{busy ? "Creating doctor…" : "Create doctor"}</button>
      </form>
    </section>
  );
}
