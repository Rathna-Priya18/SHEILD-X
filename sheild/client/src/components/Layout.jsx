import { useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Home, Users, User, Shield } from "lucide-react";

const NAV = [
  { path: "/", icon: Home, label: "Home" },
  { path: "/circle", icon: Users, label: "Circle" },
  { path: "/profile", icon: User, label: "Profile" },
];

export default function Layout({ children, hideNav = false }) {
  const nav = useNavigate();
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col">
      {children}

      {!hideNav && (
        <nav className="fixed bottom-0 left-0 right-0 z-40 safe-bottom pointer-events-none">
          <div className="max-w-lg mx-auto px-4 pb-3 pointer-events-auto">
            <div className="glass rounded-2xl border border-white/10 p-1.5 flex shadow-2xl shadow-black/40">
              {NAV.map(({ path, icon: Icon, label }) => {
                const active = location.pathname === path;
                return (
                  <button
                    key={path}
                    onClick={() => nav(path)}
                    className={`relative flex-1 flex flex-col items-center gap-0.5 py-2.5 rounded-xl transition-colors ${
                      active ? "text-white" : "text-white/45 hover:text-white/70"
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="nav-pill"
                        className="absolute inset-0 bg-sheild/25 border border-sheild/30 rounded-xl"
                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      />
                    )}
                    <Icon className={`w-5 h-5 relative z-10 ${active ? "text-sheild" : ""}`} />
                    <span className="text-[10px] font-semibold relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>
      )}
    </div>
  );
}

export function PageHeader({ title, subtitle, icon: Icon = Shield, onBack }) {
  const nav = useNavigate();

  return (
    <header className="glass sticky top-0 z-40 border-b border-white/10 px-4 py-3 safe-top">
      <div className="max-w-lg mx-auto">
        <button
          onClick={onBack || (() => nav("/"))}
          className="text-sheild hover:text-white text-sm font-medium mb-2 transition"
        >
          ← Back
        </button>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sheild/30 to-coral/20 flex items-center justify-center border border-white/10">
            <Icon className="w-5 h-5 text-sheild" />
          </div>
          <div>
            <h1 className="text-xl font-bold">{title}</h1>
            {subtitle && <p className="text-xs text-white/45">{subtitle}</p>}
          </div>
        </div>
      </div>
    </header>
  );
}
