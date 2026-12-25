import { useState } from "react";
import { api } from "../../config/api";
import { btn, card, input } from "../../components/ui";

export default function Contact() {
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    setBusy(true);
    setMessage("");
    setSent(false);
    try {
      const result = await api("/contact", "POST", body);
      setMessage(result.message);
      setSent(true);
      form.reset();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto grid max-w-4xl gap-8 md:grid-cols-2">
      <div className="space-y-4">
        <p className="font-semibold uppercase tracking-wider text-emerald-800">Get in touch</p>
        <h1 className="text-3xl font-bold">Contact the clinic</h1>
        <p className="text-slate-600">Questions about the clinic or need help finding the right care? Send our team a message.</p>
        <div className={`${card} space-y-2`}>
          <h2 className="font-bold">Clinic contact details</h2>
          <p>CarePoint Clinic</p>
          <p>123 Wellness Avenue, Your City</p>
          <p>Phone: (555) 010-2020</p>
          <p>Email: gavandemontyyy@gmail.com</p>
          <p className="pt-2 text-sm text-slate-500">The address and phone shown above are sample clinic details.</p>
        </div>
      </div>
      <form className={`${card} space-y-4`} onSubmit={submit}>
        <h2 className="text-xl font-bold">Send us a message</h2>
        <label className="block space-y-1">
          <span className="text-sm font-semibold">Your name</span>
          <input className={input} name="name" autoComplete="name" required />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-semibold">Email address</span>
          <input className={input} name="email" type="email" autoComplete="email" required />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-semibold">Message</span>
          <textarea className={`${input} min-h-32`} name="message" rows="5" required />
        </label>
        {message && <p role={sent ? "status" : "alert"} className={sent ? "text-sm text-emerald-700" : "text-sm text-rose-700"}>{message}</p>}
        <button className={btn} disabled={busy}>{busy ? "Sending…" : "Send message"}</button>
      </form>
    </section>
  );
}
