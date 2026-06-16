import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import API from "../api";
import { useStore } from "../store";
import { useGeolocation } from "../hooks/useGeolocation";
import { emitLocationUpdate } from "../lib/socket";
import Layout from "../components/Layout";
import ConnectionStatus from "../components/ConnectionStatus";
import LocationMap from "../components/LocationMap";
import DangerReport from "../components/DangerReport";
import SOSButton from "../components/SOSButton";
import SafetyScore from "../components/SafetyScore";
import VoiceGuardian from "../components/VoiceGuardian";
import {
  Menu,
  LogOut,
  MapPin,
  Users,
  User,
  Shield,
  Radio,
  Phone,
  ExternalLink,
  Siren,
  Navigation,
  AlertTriangle,
} from "lucide-react";

export default function Home() {
  const {
    position,
    accuracy,
    status,
    error: geoError,
    permissionState,
    isLive,
    isLoading: geoLoading,
    requestLocation,
  } = useGeolocation();
  const { openLocationSettings } = useGeolocation();
  const [manualLocation, setManualLocation] = useState(null);
  const [manualLat, setManualLat] = useState("");
  const [manualLng, setManualLng] = useState("");
  const effectivePosition = manualLocation ?? position;
  const [safety, setSafety] = useState({ score: null, recommendation: "", riskLevel: "" });
  const [scoreLoading, setScoreLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [police, setPolice] = useState(null);
  const [nearbyPolice, setNearbyPolice] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const user = useStore((s) => s.user);
  const logout = useStore((s) => s.logout);
  const activeSosId = useStore((s) => s.activeSosId);
  const nav = useNavigate();

  useEffect(() => {
    const effectivePosition = manualLocation ?? position;

    const fetchSafety = async () => {
      try {
        const hour = new Date().getHours();
        const { data } = await API.get(
          `/safety/score?lat=${effectivePosition.lat}&lng=${effectivePosition.lng}&hour=${hour}`
        );
        setSafety({
          score: data.safetyScore,
          recommendation: data.recommendation,
          riskLevel: data.riskLevel,
        });
        setHotspots(data.hotspots || []);
      } catch {
        const hour = new Date().getHours();
        const fallback = hour >= 22 || hour <= 5 ? 35 : hour >= 18 ? 55 : 72;
        setSafety({
          score: fallback,
          recommendation: "Using offline estimate — connect for live AI score",
          riskLevel: fallback < 40 ? "HIGH" : "MODERATE",
        });
      } finally {
        setScoreLoading(false);
      }
    };

    const fetchPolice = async () => {
      try {
        const [nearest, nearby] = await Promise.all([
          API.get(`/police/nearest?lat=${effectivePosition.lat}&lng=${effectivePosition.lng}`),
          API.get(`/police/nearby?lat=${effectivePosition.lat}&lng=${effectivePosition.lng}&radius=8`),
        ]);
        setPolice(nearest.data.station);
        setNearbyPolice((nearby.data || []).slice(0, 3));
      } catch {
        setPolice(null);
      }
    };

    fetchSafety();
    fetchPolice();
    const interval = setInterval(fetchSafety, 30000);
    return () => clearInterval(interval);
  }, [position, manualLocation]);

  useEffect(() => {
    emitLocationUpdate({
      sosId: activeSosId,
      tripId: user?.id,
      lat: effectivePosition.lat,
      lng: effectivePosition.lng,
    });
    if (!activeSosId) return;
    const interval = setInterval(() => {
      emitLocationUpdate({ sosId: activeSosId, lat: effectivePosition.lat, lng: effectivePosition.lng });
    }, 3000);
    return () => clearInterval(interval);
  }, [effectivePosition, activeSosId, user?.id]);

  const handleLogout = () => {
    logout();
    nav("/login");
  };

  return (
    <Layout>
      <div className="min-h-screen pb-44 safe-bottom">
        <header className="glass sticky top-0 z-40 border-b border-white/10 px-4 py-3 safe-top">
          <div className="flex justify-between items-center max-w-lg mx-auto">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sheild to-coral flex items-center justify-center shadow-lg shadow-sheild/30">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-white/45 text-[11px] uppercase tracking-widest">SHEILD</p>
                <h1 className="text-base font-bold leading-tight">{user?.name}</h1>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ConnectionStatus />
              <div className="relative">
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="p-2.5 hover:bg-white/10 rounded-xl transition active:scale-95"
                  aria-label="Menu"
                >
                  <Menu className="w-5 h-5" />
                </button>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                    <div className="absolute right-0 mt-2 glass rounded-xl border border-white/10 min-w-44 py-1 z-50 shadow-2xl">
                      <button
                        onClick={() => { nav("/circle"); setMenuOpen(false); }}
                        className="w-full px-4 py-3 text-left hover:bg-white/10 flex items-center gap-2 text-sm"
                      >
                        <Users className="w-4 h-4 text-sheild" /> Trusted Circle
                      </button>
                      <button
                        onClick={() => { nav("/profile"); setMenuOpen(false); }}
                        className="w-full px-4 py-3 text-left hover:bg-white/10 flex items-center gap-2 text-sm"
                      >
                        <User className="w-4 h-4 text-emerald-400" /> Profile
                      </button>
                      <hr className="border-white/10 my-1" />
                      <button
                        onClick={handleLogout}
                        className="w-full px-4 py-3 text-left hover:bg-red-500/20 text-red-400 flex items-center gap-2 text-sm"
                      >
                        <LogOut className="w-4 h-4" /> Logout
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-lg mx-auto px-4 pt-4 space-y-4">
          {activeSosId && (
            <motion.button
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => nav(`/track/${activeSosId}`)}
              className="w-full rounded-2xl p-4 bg-red-500/15 border border-red-500/40 flex items-center gap-3 text-left"
            >
              <Siren className="w-6 h-6 text-red-400 animate-pulse" />
              <div className="flex-1">
                <p className="font-bold text-red-300 text-sm">Emergency Active</p>
                <p className="text-xs text-white/55">Tap to view live tracking →</p>
              </div>
            </motion.button>
          )}

          <LocationMap position={effectivePosition} police={nearbyPolice} hotspots={hotspots} height="220px" />

          {!isLive && (
            <div className="glass rounded-2xl p-4 border border-amber-500/30 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-amber-300">
                  {geoLoading ? "Acquiring GPS…" : permissionState === "denied" ? "GPS permission denied" : "GPS not active"}
                </p>
                <p className="text-xs text-white/55 mt-1">
                  {permissionState === "denied"
                    ? "Allow location access in your browser settings and reload the page."
                    : geoError || "Map may show a default location until you allow GPS access."}
                </p>
                <div className="mt-2 flex flex-col gap-2">
                  {permissionState === "denied" ? (
                    <>
                      <button
                        onClick={openLocationSettings}
                        className="w-full px-3 py-2 rounded-lg bg-amber-500/20 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Navigation className="w-3.5 h-3.5" /> Open Location Settings
                      </button>
                      <button
                        onClick={requestLocation}
                        className="w-full px-3 py-2 rounded-lg bg-white/10 text-white text-xs font-bold"
                      >
                        Retry After Allow
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={requestLocation}
                      className="w-full px-3 py-2 rounded-lg bg-amber-500/20 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Navigation className="w-3.5 h-3.5" /> Enable GPS
                    </button>
                  )}

                  <button
                    onClick={() => {
                      const lat = parseFloat(manualLat);
                      const lng = parseFloat(manualLng);
                      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
                        return;
                      }
                      setManualLocation({ lat, lng });
                    }}
                    disabled={!manualLat || !manualLng}
                    className="w-full px-3 py-2 rounded-lg bg-white/10 text-white text-xs font-bold disabled:opacity-40"
                  >
                    Use Manual Location
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Latitude"
                    value={manualLat}
                    onChange={(e) => setManualLat(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-black/60 px-3 py-2 text-sm text-white"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Longitude"
                    value={manualLng}
                    onChange={(e) => setManualLng(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-black/60 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
            </div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass rounded-2xl p-4 flex items-center gap-3 border border-white/10"
          >
            <div className="p-2.5 bg-sheild/20 rounded-xl">
              <MapPin className="w-4 h-4 text-sheild" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] text-white/45 uppercase tracking-widest">GPS Location</p>
              <p className="font-mono text-sm truncate">
                {geoLoading
                  ? "Locating…"
                  : `${effectivePosition.lat.toFixed(5)}, ${effectivePosition.lng.toFixed(5)}`}
              </p>
              {isLive && accuracy != null && (
                <p className="text-[10px] text-white/35 mt-0.5">±{Math.round(accuracy)}m accuracy</p>
              )}
            </div>
            <div
              className={`flex items-center gap-1 text-[10px] font-bold ${
                isLive ? "text-emerald-400" : manualLocation ? "text-blue-400" : "text-amber-400"
              }`}
            >
              <Radio className="w-3 h-3" />
              {isLive ? "LIVE" : manualLocation ? "MANUAL" : status === "denied" ? "DENIED" : "EST."}
            </div>
          </motion.div>

          <SafetyScore
            score={safety.score}
            loading={scoreLoading}
            recommendation={safety.recommendation}
            riskLevel={safety.riskLevel}
          />

          {police && (
            <div className="glass rounded-2xl p-4 border border-blue-500/20 space-y-2">
              <p className="text-[10px] text-white/45 uppercase tracking-widest">Nearest Police</p>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-bold">{police.name}</p>
                  <p className="text-xs text-white/55 mt-0.5">{police.jurisdiction} · {police.distance}</p>
                </div>
                <a
                  href={`tel:${police.phone}`}
                  className="flex-shrink-0 p-2.5 bg-blue-500/20 rounded-xl text-blue-400 hover:bg-blue-500/30 transition"
                >
                  <Phone className="w-5 h-5" />
                </a>
              </div>
              <a
                href={`https://maps.google.com/?q=${effectivePosition.lat},${effectivePosition.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-sheild flex items-center gap-1 hover:underline"
              >
                <ExternalLink className="w-3 h-3" /> Open directions
              </a>
            </div>
          )}

          <VoiceGuardian />
          <DangerReport position={effectivePosition} />

          <div className="grid grid-cols-2 gap-3">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => nav("/circle")}
              className="action-btn action-btn-purple"
            >
              <div className="action-btn-icon bg-sheild/20 text-sheild">
                <Users className="w-6 h-6 text-sheild" />
              </div>
              <p className="font-bold text-sm mt-3">Trusted Circle</p>
              <p className="text-[11px] text-white/45 mt-0.5">Emergency contacts</p>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => nav("/profile")}
              className="action-btn action-btn-green"
            >
              <div className="action-btn-icon bg-emerald-500/20 text-emerald-400">
                <User className="w-6 h-6 text-emerald-400" />
              </div>
              <p className="font-bold text-sm mt-3">My Profile</p>
              <p className="text-[11px] text-white/45 mt-0.5">View & update info</p>
            </motion.button>
          </div>

          <SOSButton position={position} gpsReady={isLive} />
        </main>
      </div>
    </Layout>
  );
}
