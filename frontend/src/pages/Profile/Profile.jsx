import { useState } from "react";
import MyAppointment from "../../components/MyAppointment/MyAppointment";
import { api } from "../../config/api";
import { btn, card, ghost, input } from "../../components/ui";

export default function Profile({ user, onUpdate, onAccountDeleted }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");

  async function saveProfile(event) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    setMessage("");
    try {
      const data = await api("/auth/profile", "PATCH", {
        name: form.name,
        phone: form.phone,
        age: Number(form.age),
        gender: form.gender,
      });
      onUpdate(data.user);
      setEditing(false);
      setMessage("Profile updated.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteAccount() {
    if (!window.confirm("Permanently delete your account and all your appointment records? This cannot be undone.")) return;
    setDeleting(true);
    setMessage("");
    try {
      await api("/auth/profile", "DELETE");
      onAccountDeleted();
    } catch (error) {
      setMessage(error.message);
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-8">
      <section className={`${card} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold uppercase tracking-wider text-emerald-800">Account</p>
            <h1 className="mt-1 text-3xl font-bold">Your profile</h1>
          </div>
          {!editing && <button className={ghost} onClick={() => { setMessage(""); setEditing(true); }}>Edit profile</button>}
        </div>
        {editing ? (
          <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-semibold">
              <span>Name</span>
              <input className={input} name="name" defaultValue={user?.name || ""} required maxLength={100} />
            </label>
            <label className="space-y-1 text-sm font-semibold">
              <span>Phone number</span>
              <input className={input} name="phone" type="tel" autoComplete="tel" defaultValue={user?.phone || ""} />
            </label>
            <label className="space-y-1 text-sm font-semibold">
              <span>Age</span>
              <input className={input} name="age" type="number" min="0" max="120" step="1" defaultValue={user?.age ?? ""} required />
            </label>
            <label className="space-y-1 text-sm font-semibold">
              <span>Gender</span>
              <select className={input} name="gender" defaultValue={user?.gender || ""} required>
                <option value="" disabled>Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </label>
            <label className="space-y-1 text-sm font-semibold sm:col-span-2">
              <span>Email (login address)</span>
              <input className={`${input} bg-slate-100`} value={user?.email || ""} readOnly />
              <span className="block font-normal text-slate-500">Email changes require a separate verification flow.</span>
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <button className={btn} disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
              <button className={ghost} type="button" disabled={saving} onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </form>
        ) : (
          <dl className="grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-sm text-slate-500">Name</dt>
              <dd className="font-semibold">{user?.name || "Not provided"}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-500">Phone number</dt>
              <dd className="font-semibold">{user?.phone || "Not provided"}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-500">Email</dt>
              <dd className="font-semibold">{user?.email || "Not provided"}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-500">Age</dt>
              <dd className="font-semibold">{user?.age ?? "Not provided"}</dd>
            </div>
            <div>
              <dt className="text-sm text-slate-500">Gender</dt>
              <dd className="font-semibold">{user?.gender || "Not provided"}</dd>
            </div>
          </dl>
        )}
        {message && <p role={message === "Profile updated." ? "status" : "alert"} className={message === "Profile updated." ? "text-sm text-emerald-700" : "text-sm text-rose-700"}>{message}</p>}
      </section>
      <section className={`${card} flex flex-wrap items-center justify-between gap-4 border-rose-200`}>
        <div>
          <h2 className="font-bold text-slate-900">Delete account</h2>
          <p className="mt-1 text-sm text-slate-600">Your appointment records will be deleted and any active booking times released.</p>
        </div>
        <button
          type="button"
          className="rounded-lg border border-rose-700 px-4 py-2 font-semibold text-rose-700 disabled:opacity-40"
          onClick={deleteAccount}
          disabled={deleting || saving}
        >
          {deleting ? "Deleting account…" : "Delete my account"}
        </button>
      </section>
      <MyAppointment />
    </div>
  );
}
