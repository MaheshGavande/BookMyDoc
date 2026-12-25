import { Link } from "react-router-dom";
import { card } from "../../components/ui";

const services = [
  { title: "Find a doctor", description: "Sign in to browse our care team and view available appointment times." },
  { title: "Appointments", description: "Sign in to book a visit and manage your upcoming appointments." },
  { title: "Contact us", description: "Have a question? Visit our contact page to reach the clinic team.", to: "/contact", action: "Contact the clinic" },
];

export default function HomePage({ user }) {
  return (
    <div className="space-y-12">
      <section className="rounded-3xl bg-emerald-950 px-6 py-12 text-white sm:px-10 sm:py-16">
        <p className="mb-3 font-semibold uppercase tracking-widest text-emerald-200">CarePoint Clinic</p>
        <h1 className="max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">Care that puts you first.</h1>
        <p className="mt-4 max-w-xl text-lg text-emerald-50">Meet our doctors, find a time that works for you, and take the next step in your care.</p>
        <Link to={user ? "/doctors" : "/login"} className="mt-7 inline-flex rounded-lg bg-[#f4ead7] px-5 py-3 font-bold text-emerald-950 transition hover:bg-white">Explore our doctors</Link>
      </section>

      <section className="space-y-5">
        <div>
          <p className="font-semibold uppercase tracking-wider text-emerald-800">Your care, made simple</p>
          <h2 className="mt-1 text-3xl font-bold">How can we help?</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {services.map((service) => (
            <article key={service.title} className={`${card} flex flex-col gap-3`}>
              <h3 className="text-xl font-bold">{service.title}</h3>
              <p className="flex-1 text-slate-600">{service.description}</p>
              {service.to && <Link to={service.to} className="font-semibold text-emerald-800 underline">{service.action}</Link>}
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-6 rounded-2xl bg-slate-100 p-6 sm:grid-cols-2 sm:p-8">
        <div>
          <p className="font-semibold uppercase tracking-wider text-emerald-800">About our clinic</p>
          <h2 className="mt-1 text-2xl font-bold">A welcoming place to get well</h2>
          <p className="mt-3 text-slate-600">Our care team is here to make it easier to find the right doctor and plan your visit. Browse specialties and appointment availability online.</p>
        </div>
        <div>
          <h2 className="text-xl font-bold">Plan your visit</h2>
          <p className="mt-3 text-slate-600">Sign in to view doctors, choose an available time, and manage your appointments.</p>
          <p className="mt-3 text-sm text-slate-500">Clinic hours: Monday–Friday, 9:00 AM–5:00 PM</p>
        </div>
      </section>
    </div>
  );
}
