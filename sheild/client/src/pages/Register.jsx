import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import API from "../api";
import { useStore } from "../store";
import { Shield } from "lucide-react";

export default function Register() {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
    bloodGroup: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const login = useStore((s) => s.login);
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await API.post("/auth/register", form);
      login(data.user, data.token);
      nav("/");
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 right-0 w-64 h-64 bg-coral/10 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-3xl p-8 w-full max-w-sm space-y-5 border border-white/10 relative z-10"
      >
        <div className="text-center">
          <Shield className="w-12 h-12 text-sheild mx-auto mb-3" />
          <h1 className="text-3xl font-black">
            Join <span className="text-coral">SHEILD</span>
          </h1>
          <p className="text-white/50 text-sm mt-1">Create your safety profile</p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <input
            placeholder="Full Name"
            className="input-field"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <input
            type="tel"
            placeholder="Phone (+91...)"
            className="input-field"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            required
          />
          <input
            type="email"
            placeholder="Email (optional)"
            className="input-field"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <select
            className="input-field"
            value={form.bloodGroup}
            onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
          >
            <option value="">Blood group (optional)</option>
            {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
              <option key={bg} value={bg}>{bg}</option>
            ))}
          </select>
          <input
            type="password"
            placeholder="Password (min 6 chars)"
            className="input-field"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
            minLength={6}
          />

          {error && (
            <div className="p-3 rounded-xl bg-coral/15 border border-coral/40 text-sm text-coral">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-sheild to-coral font-semibold hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Creating…" : "Create Account"}
          </button>
        </form>

        <p className="text-center text-sm text-white/60">
          Already registered?{" "}
          <button onClick={() => nav("/login")} className="text-sheild hover:underline font-semibold">
            Sign in
          </button>
        </p>
      </motion.div>
    </div>
  );
}
