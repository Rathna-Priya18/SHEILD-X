import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import API from "../api";
import { useStore } from "../store";
import { resolveMediaUrl } from "../lib/media";
import { AlertCircle, Phone, Siren, ExternalLink, Camera, CameraOff } from "lucide-react";

const HOLD_MS = 2000;

async function getCameraStream() {
  const attempts = [
    { video: { facingMode: { ideal: "environment" } }, audio: false },
    { video: { facingMode: "user" }, audio: false },
    { video: true, audio: false },
  ];
  let lastError;
  for (const constraints of attempts) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError || new Error("No camera available");
}

async function captureEvidencePhoto() {
  const stream = await getCameraStream();
  const video = document.createElement("video");
  video.setAttribute("playsinline", "true");
  video.muted = true;
  video.srcObject = stream;

  await new Promise((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error("Camera failed to start"));
    video.play().catch(reject);
  });

  await new Promise((r) => setTimeout(r, 900));

  if (!video.videoWidth || !video.videoHeight) {
    stream.getTracks().forEach((t) => t.stop());
    throw new Error("Camera not ready — no video frame");
  }

  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0);
  stream.getTracks().forEach((t) => t.stop());

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Failed to encode photo"))), "image/jpeg", 0.88);
  });

  const previewUrl = URL.createObjectURL(blob);
  return { blob, previewUrl };
}

export default function SOSButton({ position, gpsReady = true }) {
  const [active, setActive] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [captureStatus, setCaptureStatus] = useState("");
  const holdTimer = useRef(null);
  const holdStart = useRef(null);
  const setActiveSosId = useStore((s) => s.setActiveSosId);
  const nav = useNavigate();

  const triggerSOS = async () => {
    if (!gpsReady) {
      setResult({ error: "Waiting for GPS fix. Enable location and try again.", sosId: null });
      return;
    }

    setLoading(true);
    setActive(true);
    setCaptureStatus("");

    try {
      const { data } = await API.post("/sos/trigger", {
        lat: position.lat,
        lng: position.lng,
        triggerType: "button",
      });

      if (data.sosId) setActiveSosId(data.sosId);

      let evidenceHash = null;
      let evidenceUrl = null;
      let evidencePreview = null;
      let captureFailed = false;

      setCaptureStatus("Opening camera…");
      try {
        const { blob, previewUrl } = await captureEvidencePhoto();
        evidencePreview = previewUrl;

        if (data.sosId) {
          setCaptureStatus("Uploading evidence…");
          const fd = new FormData();
          fd.append("media", blob, "evidence.jpg");
          fd.append("type", "image");
          fd.append("lat", String(position.lat));
          fd.append("lng", String(position.lng));

          const upload = await API.post(`/sos/${data.sosId}/evidence`, fd, {
            timeout: 30000,
          });
          evidenceHash = upload.data.hash || upload.data.tamperProofHash || upload.data.sha256_hash;
          evidenceUrl = resolveMediaUrl(upload.data.url || upload.data.media_url || upload.data.mediaUrl);
        }
      } catch (camErr) {
        captureFailed = true;
        console.warn("Evidence capture failed:", camErr.message);
        setCaptureStatus(camErr.message || "Camera unavailable");
      }

      if (data.sosId) {
        const summary = await API.get(`/sos/${data.sosId}/summary`);
        setResult({
          ...data,
          summary: summary.data.summary,
          evidenceHash,
          evidenceUrl,
          evidencePreview,
          captureFailed,
        });
      } else {
        setResult(data);
      }
    } catch (e) {
      setResult({ error: e.response?.data?.error || e.message, sosId: null });
    } finally {
      setLoading(false);
      setCaptureStatus("");
    }
  };

  const handleResolve = async () => {
    if (!result?.sosId) return;
    if (result.evidencePreview) URL.revokeObjectURL(result.evidencePreview);
    try {
      await API.post(`/sos/${result.sosId}/resolve`, { status: "resolved" });
      setActiveSosId(null);
      setResult(null);
      setActive(false);
    } catch {
      console.error("Failed to resolve SOS");
    }
  };

  const cancelHold = () => {
    if (holdTimer.current) clearInterval(holdTimer.current);
    holdTimer.current = null;
    holdStart.current = null;
    setHoldProgress(0);
  };

  const startHold = () => {
    if (loading || (active && result && !result.error)) return;
    holdStart.current = Date.now();
    holdTimer.current = setInterval(() => {
      const elapsed = Date.now() - holdStart.current;
      const progress = Math.min(100, (elapsed / HOLD_MS) * 100);
      setHoldProgress(progress);
      if (progress >= 100) {
        cancelHold();
        triggerSOS();
      }
    }, 50);
  };

  const photoSrc = result?.evidenceUrl || result?.evidencePreview;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 safe-bottom pointer-events-none">
      <div className="max-w-lg mx-auto px-4 pb-4 pt-2 flex flex-col items-center gap-3 pointer-events-auto">
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16 }}
              className={`w-full rounded-2xl p-4 border backdrop-blur-xl shadow-2xl ${
                result.error
                  ? "border-red-500/50 bg-red-950/80"
                  : "border-emerald-500/50 bg-emerald-950/80"
              }`}
            >
              {result.error ? (
                <div>
                  <p className="text-red-400 font-bold flex items-center gap-2 mb-1 text-sm">
                    <AlertCircle className="w-4 h-4" /> Alert Failed
                  </p>
                  <p className="text-xs text-white/70">{result.error}</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <Siren className="w-5 h-5 text-red-400 animate-pulse" />
                    <p className="text-emerald-400 font-bold">SOS ACTIVATED</p>
                  </div>

                  {photoSrc ? (
                    <div className="rounded-xl overflow-hidden border border-white/15 bg-black/40">
                      <img
                        src={photoSrc}
                        alt="Captured evidence"
                        className="w-full max-h-40 object-cover"
                      />
                      <p className="text-[10px] text-center py-1.5 text-white/50 flex items-center justify-center gap-1">
                        <Camera className="w-3 h-3" /> Evidence photo captured
                      </p>
                    </div>
                  ) : result.captureFailed ? (
                    <p className="text-xs text-amber-400 flex items-center gap-1.5 bg-amber-500/10 rounded-lg p-2">
                      <CameraOff className="w-4 h-4" />
                      Photo not captured — allow camera permission and retry SOS
                    </p>
                  ) : null}

                  <div className="text-xs space-y-1.5 text-white/75 bg-black/30 rounded-xl p-3">
                    <p>✅ Circle: {result.circleAlerts} contacts notified</p>
                    {result.policeAlert && (
                      <p>🚓 Police: {result.policeAlert.name} ({result.policeAlert.distance})</p>
                    )}
                    <p>📍 Location: {position.lat.toFixed(5)}, {position.lng.toFixed(5)}</p>
                    {result.evidenceHash ? (
                      <p className="font-mono text-[10px] text-yellow-400/80 break-all">
                        🔒 SHA-256: {result.evidenceHash.slice(0, 32)}…
                      </p>
                    ) : null}
                  </div>

                  {result.summary && (
                    <p className="text-[11px] text-white/55 italic border-t border-white/10 pt-2 line-clamp-3">
                      📋 {result.summary.slice(0, 150)}…
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => nav(`/track/${result.sosId}`)}
                      className="btn-glow-purple py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4" /> Live Track
                    </button>
                    <button
                      onClick={handleResolve}
                      className="btn-glow-green py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2"
                    >
                      <Phone className="w-4 h-4" /> Resolved
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="w-full">
          {loading && captureStatus && (
            <p className="text-center text-amber-300 text-[11px] mb-2">{captureStatus}</p>
          )}

          {active && !result?.error && (
            <div className="h-1.5 rounded-full bg-red-900/60 mb-2 overflow-hidden">
              <motion.div
                className="h-full w-1/3 rounded-full bg-gradient-to-r from-transparent via-red-400 to-transparent"
                animate={{ x: ["-100%", "400%"] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
              />
            </div>
          )}

          <motion.button
            whileTap={{ scale: 0.98 }}
            onPointerDown={startHold}
            onPointerUp={cancelHold}
            onPointerLeave={cancelHold}
            disabled={loading || (active && result && !result.error)}
            className="sos-btn w-full relative overflow-hidden rounded-2xl py-5 disabled:opacity-60 select-none touch-none"
          >
            {holdProgress > 0 && holdProgress < 100 && (
              <div
                className="absolute inset-0 bg-white/15 transition-all"
                style={{ width: `${holdProgress}%` }}
              />
            )}
            <div className="absolute inset-0 sos-btn-shine" />
            <span className="relative flex items-center justify-center gap-3 font-black text-lg tracking-widest text-white">
              {loading ? (
                <>
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                  >
                    <Siren className="w-6 h-6" />
                  </motion.span>
                  SENDING ALERT…
                </>
              ) : (
                <>
                  <Siren className="w-7 h-7" />
                  HOLD FOR SOS
                </>
              )}
            </span>
          </motion.button>

          <p className="text-center text-white/40 text-[11px] mt-2.5 font-medium">
            {loading
              ? "Alerting circle + police + capturing photo…"
              : !gpsReady
                ? "Enable GPS before triggering SOS"
                : active
                  ? "Emergency active — location streaming live"
                  : "Hold 2s · alerts circle · police · camera photo"}
          </p>
        </div>
      </div>
    </div>
  );
}
