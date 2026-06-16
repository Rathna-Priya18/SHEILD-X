import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api";
import { useStore } from "../store";
import Layout, { PageHeader } from "../components/Layout";
import { Save, LogOut, User } from "lucide-react";

export default function Profile() {
  const user = useStore((s) => s.user);
  const logout = useStore((s) => s.logout);
  const updateUser = useStore((s) => s.updateUser);
  const nav = useNavigate();

  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    bloodGroup: user?.blood_group || "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await API.put("/auth/profile", {
        name: form.name,
        email: form.email,
        bloodGroup: form.bloodGroup,
      });
      updateUser(data);
      setMessage("Profile updated successfully");
      setTimeout(() => setMessage(""), 3000);
    } catch (e) {
      setMessage(e.response?.data?.error || "Update failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <PageHeader title="Profile" subtitle="Your safety identity" icon={User} />

      <main className="max-w-lg mx-auto p-4 pb-32 space-y-6">
        <div className="glass rounded-2xl p-6 border border-sheild/20 text-center">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-sheild to-coral mx-auto mb-3 flex items-center justify-center text-3xl font-black text-white shadow-lg shadow-sheild/25">
            {user?.name?.[0]?.toUpperCase() || "?"}
          </div>
          <p className="text-xl font-bold">{user?.name}</p>
          <p className="text-white/50 text-sm">{user?.phone}</p>
          {user?.blood_group && (
            <span className="inline-block mt-2 px-3 py-1 rounded-full bg-red-500/15 text-red-300 text-xs font-medium">
              Blood: {user.blood_group}
            </span>
          )}
        </div>

        <form onSubmit={handleSave} className="glass rounded-2xl p-5 space-y-4 border border-white/10">
          <div>
            <label className="text-xs text-white/50 mb-1.5 block">Full Name</label>
            <input
              className="input-field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="text-xs text-white/50 mb-1.5 block">Email</label>
            <input
              type="email"
              className="input-field"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div>
            <label className="text-xs text-white/50 mb-1.5 block">Blood Group</label>
            <select
              className="input-field"
              value={form.bloodGroup}
              onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
            >
              <option value="">Not specified</option>
              {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
          </div>

          {message && (
            <p className={`text-sm text-center ${message.includes("success") ? "text-emerald-400" : "text-red-400"}`}>
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-sheild to-coral rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" /> Save Changes
          </button>
        </form>

        <div className="glass rounded-xl p-4 border border-red-500/20">
          <p className="font-bold text-red-400 text-sm mb-3">Account</p>
          <button
            onClick={() => {
              if (confirm("Log out of SHEILD?")) {
                logout();
                nav("/login");
              }
            }}
            className="w-full py-3 bg-red-500/15 hover:bg-red-500/25 text-red-400 rounded-xl font-semibold flex items-center justify-center gap-2 transition"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </main>
    </Layout>
  );
}
