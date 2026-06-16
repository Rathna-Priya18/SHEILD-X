import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Send, X } from "lucide-react";
import API from "../api";

const CATEGORIES = [
  { value: "harassment", label: "Harassment" },
  { value: "unsafe_area", label: "Unsafe area" },
  { value: "poor_lighting", label: "Poor lighting" },
  { value: "suspicious", label: "Suspicious activity" },
];

export default function DangerReport({ position }) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("unsafe_area");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      await API.post("/safety/report", {
        lat: position.lat,
        lng: position.lng,
        category,
        description,
      });
      setMessage("Report submitted — thank you for helping the community.");
      setDescription("");
      setTimeout(() => {
        setOpen(false);
        setMessage("");
      }, 2500);
    } catch {
      setMessage("Could not submit report. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setOpen(true)}
        className="w-full action-btn action-btn-amber flex items-center gap-4 transition text-left"
      >
        <div className="action-btn-icon bg-amber-500/20 text-amber-400">
          <AlertTriangle className="w-6 h-6 text-amber-400" />
        </div>
        <div className="flex-1">
          <p className="font-bold text-sm">Report Danger Zone</p>
          <p className="text-[11px] text-white/45 mt-0.5">Help others avoid unsafe areas</p>
        </div>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass w-full max-w-md rounded-2xl p-5 border border-white/15 space-y-4"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-lg">Report Danger</h3>
                  <p className="text-xs text-white/45 mt-0.5">Location pinned to your GPS</p>
                </div>
                <button onClick={() => setOpen(false)} className="p-1.5 hover:bg-white/10 rounded-lg">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={submit} className="space-y-3">
                <select
                  className="input-field"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <textarea
                  className="input-field min-h-[80px] resize-none"
                  placeholder="Describe what happened (optional)"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
                {message && (
                  <p className={`text-sm ${message.includes("thank") ? "text-emerald-400" : "text-red-400"}`}>
                    {message}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl btn-glow-purple font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  {loading ? "Submitting…" : "Submit Report"}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
