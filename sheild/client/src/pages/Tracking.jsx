import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { motion } from "framer-motion";
import API from "../api";
import { resolveMediaUrl } from "../lib/media";
import getSocket, { joinTracking, leaveTracking } from "../lib/socket";
import { MapPin, Radio, Shield, ImageOff } from "lucide-react";

export default function Tracking() {
  const { sosId } = useParams();
  const [sosData, setSOSData] = useState(null);
  const [evidence, setEvidence] = useState([]);
  const [livePos, setLivePos] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [sos, evid] = await Promise.all([
          API.get(`/sos/${sosId}`),
          API.get(`/sos/${sosId}/evidence`),
        ]);
        setSOSData(sos.data);
        setEvidence(evid.data);
        if (sos.data.lat && sos.data.lng) {
          setLivePos({ lat: sos.data.lat, lng: sos.data.lng });
        }
      } catch {
        console.error("Failed to fetch tracking data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, [sosId]);

  useEffect(() => {
    joinTracking(sosId);
    const socket = getSocket();
    const onLive = ({ lat, lng, timestamp }) => {
      setLivePos({ lat, lng, timestamp });
    };
    socket.on("location:live", onLive);
    return () => {
      socket.off("location:live", onLive);
      leaveTracking(sosId);
    };
  }, [sosId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center safe-top safe-bottom">
        <div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
            className="w-10 h-10 border-2 border-sheild border-t-transparent rounded-full mx-auto mb-3"
          />
          <p className="font-bold">Loading incident…</p>
        </div>
      </div>
    );
  }

  if (!sosData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-white/60">Incident not found</p>
      </div>
    );
  }

  const displayLat = livePos?.lat ?? sosData.lat;
  const displayLng = livePos?.lng ?? sosData.lng;

  return (
    <div className="min-h-screen p-4 pb-20 safe-top safe-bottom">
      <div className="max-w-lg mx-auto space-y-4">
        <button
          onClick={() => window.history.back()}
          className="text-sheild text-sm font-medium hover:text-white transition"
        >
          ← Back
        </button>

        <div className="glass rounded-2xl p-5 border-l-4 border-l-coral">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/50 text-xs uppercase tracking-widest">Active Incident</p>
              <h1 className="text-2xl font-black text-coral mt-0.5">🚨 SOS Event</h1>
              <p className="text-white/50 text-sm mt-1 capitalize">Status: {sosData.status}</p>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30">
              <Radio className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-400 text-[10px] font-bold">LIVE</span>
            </div>
          </div>
        </div>

        {displayLat && displayLng && (
          <a
            href={`https://maps.google.com/?q=${displayLat},${displayLng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="glass rounded-2xl p-4 flex items-center gap-3 active:bg-white/10 transition border border-white/10"
          >
            <div className="p-2.5 bg-sheild/20 rounded-xl">
              <MapPin className="w-5 h-5 text-sheild" />
            </div>
            <div className="flex-1">
              <p className="text-[10px] text-white/45 uppercase tracking-widest">Incident Location</p>
              <p className="font-mono text-sm">{displayLat.toFixed(5)}, {displayLng.toFixed(5)}</p>
              {livePos?.timestamp && (
                <p className="text-[10px] text-emerald-400 mt-0.5">
                  Updated {new Date(livePos.timestamp).toLocaleTimeString()}
                </p>
              )}
              <p className="text-xs text-sheild mt-1">Open in Google Maps →</p>
            </div>
          </a>
        )}

        <div className="glass rounded-2xl p-4 space-y-2">
          <p className="text-xs text-white/45 uppercase tracking-widest">Victim</p>
          <p className="font-bold text-lg">{sosData.name}</p>
          <p className="text-sm text-white/60">{sosData.phone}</p>
          {sosData.blood_group && (
            <p className="text-sm">🩸 Blood: <span className="font-semibold">{sosData.blood_group}</span></p>
          )}
        </div>

        <div className="glass rounded-2xl p-4 space-y-3 border border-yellow-500/20">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-yellow-400" />
            <p className="font-bold text-sm">🔒 Evidence Vault ({evidence.length})</p>
          </div>

          {evidence.length === 0 ? (
            <p className="text-sm text-white/45 text-center py-4">No evidence uploaded yet</p>
          ) : (
            <div className="space-y-3">
              {evidence.map((ev) => {
                const mediaUrl = resolveMediaUrl(ev.media_url);
                const isImage = ev.type === "image" && mediaUrl;

                return (
                  <div key={ev.id} className="p-3 bg-black/25 rounded-xl border border-white/5 space-y-2">
                    {isImage ? (
                      <a href={mediaUrl} target="_blank" rel="noopener noreferrer">
                        <img
                          src={mediaUrl}
                          alt="Evidence"
                          className="w-full rounded-lg max-h-56 object-cover border border-white/10"
                          onError={(e) => {
                            e.target.style.display = "none";
                            e.target.nextSibling?.classList.remove("hidden");
                          }}
                        />
                        <div className="hidden flex items-center gap-2 text-amber-400 text-xs py-2">
                          <ImageOff className="w-4 h-4" /> Image unavailable
                        </div>
                      </a>
                    ) : (
                      <div className="flex items-center gap-2 text-white/50 text-sm py-2">
                        <ImageOff className="w-4 h-4" />
                        {ev.type} — file not accessible
                      </div>
                    )}

                    <div className="flex items-center justify-between text-xs">
                      <span className="capitalize text-white/70">{ev.type}</span>
                      <span className="text-white/40">{ev.filesize_kb} KB</span>
                    </div>

                    {mediaUrl && (
                      <a
                        href={mediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sheild text-xs hover:underline block"
                      >
                        Open full image →
                      </a>
                    )}

                    {ev.sha256_hash && (
                      <div className="pt-2 border-t border-white/5">
                        <p className="text-[10px] text-white/40 mb-1">SHA-256 Hash</p>
                        <p className="font-mono text-[10px] text-yellow-400/90 break-all leading-relaxed">
                          {ev.sha256_hash}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {sosData.ai_summary && (
          <div className="glass rounded-2xl p-4 border-l-4 border-l-emerald-500/60 space-y-2">
            <p className="font-bold text-sm">📋 AI Police Incident Report</p>
            <pre className="text-xs text-white/75 whitespace-pre-wrap font-sans leading-relaxed">
              {sosData.ai_summary}
            </pre>
          </div>
        )}

        <div className="glass rounded-xl p-4 space-y-1 text-xs text-white/45">
          <p>🆔 {sosId}</p>
          <p>⏰ {new Date(sosData.created_at).toLocaleString()}</p>
          {sosData.resolved_at && (
            <p>✅ Resolved {new Date(sosData.resolved_at).toLocaleString()}</p>
          )}
        </div>
      </div>
    </div>
  );
}
