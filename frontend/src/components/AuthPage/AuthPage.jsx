import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { api } from "../../config/api";
import { input, btn, card } from "../ui";

const titles = { login: "Log in", register: "Create account", verify: "Verify your email", forgot: "Forgot password", reset: "Set a new password" };
const paths = { login: "login", register: "register", forgot: "forgot-password", reset: "reset-password" };

export default function AuthPage({ mode, role, onLogin }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const prefix = role === "admin" ? "/auth/admin" : "/auth";

  async function submit(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    setBusy(true);
    setMessage("");
    try {
      const data = await api(mode === "verify" ? "/auth/verify-email" : `${prefix}/${paths[mode]}`, "POST", body);
      if (mode === "login") {
        onLogin(data.user);
        const from = state?.from;
        const destination = typeof from === "string" && from.startsWith("/")
          ? from
          : from?.pathname?.startsWith("/")
            ? `${from.pathname}${from.search || ""}${from.hash || ""}`
            : "/";
        navigate(destination, { replace: true });
      }
      else if (mode === "register") navigate("/verify-email", { state: { email: body.email } });
      else if (mode === "forgot") navigate("/reset-password", { state: { email: body.email } });
      else navigate("/login");
    } catch (err) { setMessage(err.message); }
    setBusy(false);
  }
  const field = (name, placeholder, type = "text", extra) => <input className={input} name={name} placeholder={placeholder} type={type} required {...extra} />;
  const link = "block text-sm text-emerald-800 underline";

  return (
    <form key={mode} onSubmit={submit} className={`${card} mx-auto mt-10 max-w-sm space-y-3`}>
      <h1 className="text-2xl font-bold">{titles[mode]}</h1>
      {mode === "login" && state?.message && <p className="text-sm text-emerald-900">{state.message}</p>}
      {mode === "register" && field("name", "Name")}
      {mode === "register" && field("phone", "Phone number", "tel", { autoComplete: "tel" })}
      {mode === "register" && field("age", "Age", "number", { min: 0, max: 120, step: 1 })}
      {mode === "register" && (
        <label className="block space-y-1 text-sm font-semibold">
          <span>Gender</span>
          <select className={input} name="gender" defaultValue="" required>
            <option value="" disabled>Select gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        </label>
      )}
      {field("email", "Email", "email", { defaultValue: state?.email })}
      {(mode === "verify" || mode === "reset") && field("otp", "6-digit code from your email", "text", { inputMode: "numeric", maxLength: 6 })}
      {(mode === "login" || mode === "register") && field("password", "Password", "password", mode === "register" ? { minLength: 8 } : {})}
      {mode === "reset" && field("newPassword", "New password", "password", { minLength: 8 })}
      {mode === "register" && role === "admin" && field("adminCode", "Admin signup code", "password")}
      {message && <p role="alert" className="text-sm text-rose-700">{message}</p>}
      <button className={`${btn} w-full`} disabled={busy}>{busy ? "Please wait…" : titles[mode]}</button>
      {mode === "login" && <><Link className={link} to="/forgot-password">Forgot password?</Link><Link className={link} to="/register">Create an account</Link></>}
      {mode !== "login" && <Link className={link} to="/login">Back to log in</Link>}
    </form>
  );
}
