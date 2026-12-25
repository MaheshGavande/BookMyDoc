import { useEffect, useRef, useState } from "react";
import { Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { api } from "./config/api";
import Navbar from "./components/Navbar/Navbar";
import Login from "./pages/Login/Login";
import Home from "./pages/Home/Home";
import MyAppointments from "./pages/MyAppointments/MyAppointments";
import DoctorList from "./components/DoctorList/DoctorList";
import Contact from "./pages/Contact/Contact";
import Profile from "./pages/Profile/Profile";
const role = "user";
const auth = [["/login", "login"], ["/register", "register"], ["/verify-email", "verify"], ["/forgot-password", "forgot"], ["/reset-password", "reset"]];

export default function App() {
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState("");
  const [authRestored, setAuthRestored] = useState(false);
  const loginCompleted = useRef(false);
  const location = useLocation();
  const navigate = useNavigate();
  const prefix = role === "admin" ? "/auth/admin" : "/auth";

  useEffect(() => {
    let active = true;
    api(`${prefix}/session`).then((data) => {
      if (active && !loginCompleted.current) setUser(data.user);
    }).catch((error) => {
      if (active && !loginCompleted.current) setAuthError(error.message);
    }).finally(() => {
      if (active) setAuthRestored(true);
    });
    return () => { active = false; };
  }, [prefix]);

  const completeLogin = (nextUser) => {
    loginCompleted.current = true;
    setUser(nextUser);
    setAuthError("");
    setAuthRestored(true);
  };
  const returnTo = `${location.pathname}${location.search}${location.hash}`;
  const protect = (page) => user
    ? page
    : !authRestored
      ? <p className="p-6">Restoring your sign-in…</p>
      : authError
      ? <p role="alert" className="p-6 text-rose-700">{authError}</p>
      : <Navigate to="/login" replace state={{ from: returnTo, message: "Please log in to continue." }} />;
  const logout = () => api(`${prefix}/logout`, "POST")
    .then(() => { loginCompleted.current = true; setUser(null); setAuthRestored(true); navigate("/"); })
    .catch((e) => alert(e.message));
  return (
    <>
      <Navbar user={user} onLogout={logout} links={[
        ["/", "Home"],
        ...(user ? [["/doctors", "Doctors"], ["/my-appointments", "Appointments"]] : []),
        ["/contact", "Contact"],
        ...(!user ? [["/login", "Login"]] : []),
      ]} />
      <main className="mx-auto max-w-6xl p-4">
        <Routes>
          {auth.map(([path, mode]) => <Route key={path} path={path} element={<Login mode={mode} role={role} onLogin={completeLogin} />} />)}
          <Route path="/" element={<Home user={user} />} />
          <Route path="/doctors" element={protect(<DoctorList onRequireAuth={() => Boolean(user)} />)} />
          <Route path="/my-appointments" element={protect(<MyAppointments />)} />
          <Route path="/profile" element={protect(<Profile
            user={user}
            onUpdate={setUser}
            onAccountDeleted={() => {
              loginCompleted.current = true;
              setUser(null);
              navigate("/", { replace: true });
            }}
          />)} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
