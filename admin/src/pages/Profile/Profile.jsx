import { card } from "../../components/ui";

export default function Profile({ user }) {
  return (
    <section className={`${card} mx-auto max-w-2xl space-y-4`}>
      <div>
        <p className="font-semibold uppercase tracking-wider text-emerald-800">Administrator account</p>
        <h1 className="mt-1 text-3xl font-bold">Your profile</h1>
      </div>
      <dl className="grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-slate-500">Name</dt>
          <dd className="font-semibold">{user?.name || "Not provided"}</dd>
        </div>
        <div>
          <dt className="text-sm text-slate-500">Email</dt>
          <dd className="font-semibold">{user?.email || "Not provided"}</dd>
        </div>
      </dl>
    </section>
  );
}
