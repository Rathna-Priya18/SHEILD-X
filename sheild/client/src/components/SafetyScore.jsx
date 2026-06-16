import { motion } from "framer-motion";

export default function SafetyScore({ score, loading, recommendation, riskLevel }) {
  const value = score ?? 0;
  const color =
    value < 40 ? "#FF4D6D" : value < 60 ? "#F59E0B" : value < 80 ? "#3B82F6" : "#10B981";
  const label =
    riskLevel === "CRITICAL" ? "Critical" :
    riskLevel === "HIGH" ? "High Risk" :
    riskLevel === "MODERATE" ? "Moderate" :
    riskLevel === "SAFE" ? "Safe" :
    value < 40 ? "Critical" : value < 60 ? "High Risk" : value < 80 ? "Moderate" : "Safe";
  const tip =
    recommendation ||
    (value < 40
      ? "Seek a safe, crowded area immediately"
      : value >= 40 && value < 60
        ? "Stay alert — avoid isolated routes"
        : value >= 60 && value < 80
          ? "Stay aware of your surroundings"
          : "Area is relatively safe");

  return (
    <div className="glass rounded-2xl p-5 border border-sheild/20">
      {/* Header row */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-lg">🔮</span>
          <p className="text-white/70 text-sm font-medium">AI Safety Score</p>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30">
          <motion.span
            className="w-2 h-2 rounded-full bg-emerald-400"
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          <span className="text-emerald-400 text-xs font-bold tracking-wider">LIVE</span>
        </div>
      </div>

      {/* Score + label */}
      <div className="flex items-end justify-between mb-3">
        <div>
          <motion.span
            key={value}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-black tabular-nums"
            style={{ color }}
          >
            {loading ? "—" : value}
          </motion.span>
          <span className="text-white/40 text-lg font-medium ml-1">/100</span>
        </div>
        <span
          className="text-sm font-bold px-3 py-1 rounded-full"
          style={{ color, backgroundColor: `${color}22`, border: `1px solid ${color}44` }}
        >
          {label}
        </span>
      </div>

      {/* Horizontal bar gauge */}
      <div className="relative h-3 rounded-full bg-white/10 overflow-hidden mb-3">
        <div className="absolute inset-0 flex">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex-1 border-r border-white/5 last:border-r-0" />
          ))}
        </div>
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{
            background: `linear-gradient(90deg, ${color}99, ${color})`,
            boxShadow: `0 0 12px ${color}66`,
          }}
          initial={{ width: "0%" }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </div>

      {/* Scale labels */}
      <div className="flex justify-between text-[10px] text-white/30 mb-3 px-0.5">
        <span>0</span>
        <span>25</span>
        <span>50</span>
        <span>75</span>
        <span>100</span>
      </div>

      <p className="text-xs text-white/55 leading-relaxed">{tip}</p>
    </div>
  );
}
