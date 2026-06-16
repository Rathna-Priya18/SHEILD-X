import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import API from "../api";
import { useStore } from "../store";
import { Shield, Eye, EyeOff } from "lucide-react";

const DEMO = { phone: "+919876543210", password: "demo@123" };

export default function Login() {
  const [form, setForm] = useState({ phone: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPass, setShowPass] = useState(false);
  const login = useStore((s) => s.login);
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await API.post("/auth/login", form);
      login(data.user, data.token);
      nav("/");
    } catch (err) {
      setError(err.response?.data?.error || "Login failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const demoLogin = async () => {
    setForm(DEMO);
    setLoading(true);
    setError("");
    try {
      const { data } = await API.post("/auth/login", DEMO);
      login(data.user, data.token);
      nav("/");
    } catch (err) {
      setError(err.response?.data?.error || "Demo login failed — register first.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 -left-20 w-72 h-72 bg-sheild/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 -right-20 w-72 h-72 bg-coral/15 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-3xl p-8 w-full max-w-sm space-y-6 border border-white/10 relative z-10"
      >
        <div className="text-center space-y-2">
          <motion.div
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="flex justify-center mb-4"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sheild to-coral flex items-center justify-center shadow-xl shadow-sheild/30">
              <Shield className="w-8 h-8 text-white" />
            </div>
          </motion.div>
          <h1 className="text-4xl font-black tracking-tight">
            SHE<span className="text-coral">ILD</span>
          </h1>
          <p className="text-white/50 text-sm">Your AI Guardian for safe commutes</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs text-white/50 mb-1.5 font-medium">Phone Number</label>
            <input
              type="tel"
              placeholder="+91 98765 43210"
              className="input-field"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block text-xs text-white/50 mb-1.5 font-medium">Password</label>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                placeholder="••••••••"
                className="input-field pr-11"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-coral/15 border border-coral/40 text-sm text-coral">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-sheild to-coral font-semibold hover:opacity-90 disabled:opacity-50 transition shadow-lg shadow-sheild/25"
          >
            {loading ? "Signing in…" : "Sign In"}
          </button>
        </form>

        <button
          type="button"
          onClick={demoLogin}
          disabled={loading}
          className="w-full py-3 rounded-xl border border-white/15 text-sm font-medium hover:bg-white/5 transition disabled:opacity-50"
        >
          Try Demo Account
        </button>

        <p className="text-center text-xs text-white/40">
          Demo: {DEMO.phone} / {DEMO.password}
        </p>

        <div className="text-center text-sm text-white/60">
          New here?{" "}
          <button onClick={() => nav("/register")} className="text-sheild hover:underline font-semibold">
            Create account
          </button>
        </div>
      </motion.div>
    </div>
  );
}
