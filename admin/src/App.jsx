import { useEffect, useRef, useState } from "react";
import { Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { api } from "./config/api";
import Navbar from "./components/Navbar/Navbar";
import Login from "./pages/Login/Login";
import Appointments from "./pages/Appointments/Appointments";
import Doctors from "./pages/Doctors/Doctors";
import Dashboard from "./pages/Dashboard/Dashboard";
import Profile from "./pages/Profile/Profile";
import DoctorSchedule from "./pages/DoctorSchedule/DoctorSchedule";
const role = "admin";
const prefix = "/auth/admin";
const authPages = [["/login", "login"], ["/register", "register"], ["/verify-email", "verify"], ["/forgot-password", "forgot"], ["/reset-password", "reset"]];

export default function App() {
  const [user, setUser] = useState(null);
  const [authRestored, setAuthRestored] = useState(false);
  const [sessionError, setSessionError] = useState("");
  const [stats, setStats] = useState(null);
  const [statsVersion, setStatsVersion] = useState(0);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState("");
  const loginCompleted = useRef(false);
  const location = useLocation();
  const navigate = useNavigate();

  const returnTo = `${location.pathname}${location.search}${location.hash}`;
  useEffect(() => {
    let active = true;
    api(`${prefix}/session`).then((data) => {
      if (active && !loginCompleted.current) setUser(data.user);
    }).catch((error) => {
      if (active && !loginCompleted.current) setSessionError(error.message);
    }).finally(() => {
      if (active) setAuthRestored(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user || location.pathname !== "/") {
      if (!user) setStats(null);
      return;
    }
    let active = true;
    setStatsLoading(true);
    setStatsError("");
    api("/admin/stats").then((data) => {
      if (active) setStats(data);
    }).catch((error) => {
      if (!active) return;
      if (error.status === 401) {
        setUser(null);
        navigate("/login", { replace: true, state: { message: "Your admin session expired." } });
      } else {
        setStatsError(error.message);
      }
    }).finally(() => {
      if (active) setStatsLoading(false);
    });
    return () => { active = false; };
  }, [location.pathname, navigate, statsVersion, user]);

  const completeLogin = (nextUser) => {
    loginCompleted.current = true;
    setUser(nextUser);
    setSessionError("");
    setAuthRestored(true);
  };
  const guard = (page) => user
    ? page
    : !authRestored
      ? <p className="p-6">Restoring admin session…</p>
      : sessionError
        ? <p role="alert" className="p-6 text-rose-700">{sessionError}</p>
        : <Navigate to="/login" replace state={{ from: returnTo, message: "Please log in to continue." }} />;
  const logout = () => api(prefix + "/logout", "POST")
    .then(() => { loginCompleted.current = true; setUser(null); setStats(null); setAuthRestored(true); navigate("/"); })
    .catch((e) => alert(e.message));
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={user} onLogout={logout} links={[
        ["/", "Dashboard"],
        ...(user ? [["/appointments", "Appointments"], ["/doctors", "Doctors"]] : []),
      ]} />
      <div className={`flex-1 ${location.pathname === "/" ? "bg-[#EEF4FA]" : ""}`}>
        <main className="mx-auto max-w-6xl p-4">
          <Routes>
            <Route path="/" element={<Dashboard
              user={user}
              stats={stats}
              statsLoading={statsLoading}
              statsError={statsError}
              sessionError={sessionError}
              onLogin={completeLogin}
              onStatsRefresh={() => setStatsVersion((version) => version + 1)}
            />} />
            <Route path="/appointments" element={guard(<Appointments />)} />
            <Route path="/doctors" element={guard(<Doctors />)} />
            <Route path="/doctors/:doctorId/schedules" element={guard(<DoctorSchedule />)} />
            <Route path="/profile" element={guard(<Profile user={user} />)} />
            {authPages.map(([path, mode]) => <Route key={path} path={path} element={user
              ? <Navigate to="/" replace />
              : <Login mode={mode} role={role} onLogin={completeLogin} />} />)}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
