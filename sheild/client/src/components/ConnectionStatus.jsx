import { useState, useEffect } from "react";
import { Wifi, WifiOff } from "lucide-react";
import API from "../api";
import getSocket from "../lib/socket";

export default function ConnectionStatus() {
  const [apiOk, setApiOk] = useState(null);
  const [socketOk, setSocketOk] = useState(false);

  useEffect(() => {
    const check = async () => {
      try {
        const base = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");
        await fetch(`${base}/health`, { signal: AbortSignal.timeout(3000) });
        setApiOk(true);
      } catch {
        setApiOk(false);
      }
    };
    check();
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const socket = getSocket();
    const onConnect = () => setSocketOk(true);
    const onDisconnect = () => setSocketOk(false);
    setSocketOk(socket.connected);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, []);

  if (apiOk === null) return null;

  const allGood = apiOk && socketOk;

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide border ${
        allGood
          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
          : "bg-amber-500/10 border-amber-500/30 text-amber-400"
      }`}
    >
      {allGood ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
      {allGood ? "CONNECTED" : apiOk ? "API ONLY" : "OFFLINE"}
    </div>
  );
}
