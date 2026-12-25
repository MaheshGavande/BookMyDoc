import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

export default function Navbar({ links, user, onLogout }) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenu = useRef(null);
  const location = useLocation();
  const style = ({ isActive }) => `rounded-lg px-3 py-2 font-semibold transition ${isActive ? "bg-emerald-900 text-white" : "text-emerald-950 hover:bg-emerald-50"}`;
  useEffect(() => { setProfileMenuOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (!profileMenuOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (profileMenu.current && !profileMenu.current.contains(event.target)) setProfileMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [profileMenuOpen]);

  return (
    <header className="border-b border-stone-200 bg-[#fffefa]">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        <NavLink to="/" end className="mr-auto px-2 py-2 text-lg font-bold text-emerald-950">CarePoint Admin</NavLink>
        {links.map(([to, label]) => <NavLink key={to} to={to} end className={style}>{label}</NavLink>)}
        {user && (
          <div className="relative" ref={profileMenu}>
            <button
              type="button"
              aria-label="Open profile menu"
              aria-haspopup="menu"
              aria-expanded={profileMenuOpen}
              onClick={() => setProfileMenuOpen((open) => !open)}
              className="flex items-center gap-2 rounded-full border border-stone-300 px-3 py-2 font-semibold text-emerald-950 hover:bg-stone-50"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-5">
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5 20a7 7 0 0 1 14 0" strokeLinecap="round" />
              </svg>
              <span>{user.name}</span>
            </button>
            {profileMenuOpen && (
              <div role="menu" className="absolute right-0 z-10 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                <NavLink role="menuitem" to="/profile" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-slate-100">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4">
                    <circle cx="12" cy="8" r="3.5" />
                    <path d="M5 20a7 7 0 0 1 14 0" strokeLinecap="round" />
                  </svg>
                  View profile
                </NavLink>
                <button role="menuitem" onClick={onLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-rose-700 hover:bg-rose-50">
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4">
                    <path d="M10 17l5-5-5-5M15 12H3m9-8h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Log out
                </button>
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
