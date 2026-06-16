import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, MicOff, Volume2, Phone, PhoneOff } from "lucide-react";

const RESPONSES = {
  help: "Emergency detected! Help is on the way. Police are notified. Stay on the line.",
  scared: "Take deep breaths. You're not alone. I'm with you. Help arrives soon.",
  thanks: "You're welcome. Your safety is my priority. Stay strong!",
  default: "I hear you. You're safe. Keep moving to safety.",
};

function pickResponse(text) {
  const t = text.toLowerCase();
  if (t.includes("help") || t.includes("emergency") || t.includes("danger")) return RESPONSES.help;
  if (t.includes("scared") || t.includes("afraid") || t.includes("panic")) return RESPONSES.scared;
  if (t.includes("thank")) return RESPONSES.thanks;
  return RESPONSES.default;
}

export default function VoiceGuardian() {
  const [active, setActive] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  const [micLevel, setMicLevel] = useState(0);
  const [supported, setSupported] = useState(true);

  const activeRef = useRef(false);
  const speakingRef = useRef(false);
  const recognitionRef = useRef(null);
  const streamRef = useRef(null);
  const analyserRef = useRef(null);
  const animFrameRef = useRef(null);
  const audioCtxRef = useRef(null);

  useEffect(() => {
    const ok =
      ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) &&
      !!navigator.mediaDevices?.getUserMedia;
    setSupported(ok);
  }, []);

  const stopMicMonitor = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    setMicLevel(0);
  }, []);

  const startMicMonitor = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;

      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setMicLevel(Math.min(100, Math.round(avg * 1.2)));
        animFrameRef.current = requestAnimationFrame(tick);
      };
      tick();
      return true;
    } catch (e) {
      setError("Microphone blocked — allow mic in browser settings");
      return false;
    }
  }, []);

  const speak = useCallback((text) => {
    return new Promise((resolve) => {
      recognitionRef.current?.stop();
      speakingRef.current = true;
      setSpeaking(true);
      setListening(false);

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.92;
      utterance.pitch = 1;
      utterance.volume = 1;
      utterance.onend = () => {
        speakingRef.current = false;
        setSpeaking(false);
        resolve();
      };
      utterance.onerror = () => {
        speakingRef.current = false;
        setSpeaking(false);
        resolve();
      };
      speechSynthesis.cancel();
      speechSynthesis.speak(utterance);
    });
  }, []);

  const startRecognition = useCallback(() => {
    if (!activeRef.current || speakingRef.current) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* ignore */ }
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = navigator.language || "en-US";
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
      setError("");
    };

    recognition.onresult = (event) => {
      let interimText = "";
      let finalText = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += text;
        else interimText += text;
      }

      if (interimText) setInterim(interimText);
      if (finalText) {
        setTranscript(finalText);
        setInterim("");
        speak(pickResponse(finalText)).then(() => {
          if (activeRef.current) startRecognition();
        });
      }
    };

    recognition.onerror = (event) => {
      if (event.error === "no-speech") return;
      if (event.error === "aborted") return;
      const msgs = {
        "not-allowed": "Microphone permission denied",
        "service-not-allowed": "Speech service blocked — use Chrome on Android",
        network: "Network needed for speech recognition",
      };
      setError(msgs[event.error] || `Mic error: ${event.error}`);
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
      if (activeRef.current && !speakingRef.current) {
        setTimeout(() => {
          try { recognition.start(); } catch { /* already running */ }
        }, 400);
      }
    };

    try {
      recognition.start();
    } catch {
      setTimeout(() => {
        try { recognition.start(); } catch { /* ignore */ }
      }, 500);
    }
  }, [speak]);

  const stopGuardian = useCallback(() => {
    activeRef.current = false;
    setActive(false);
    setSpeaking(false);
    setListening(false);
    setTranscript("");
    setInterim("");
    setError("");
    speakingRef.current = false;
    speechSynthesis.cancel();
    try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    stopMicMonitor();
  }, [stopMicMonitor]);

  const startGuardian = async () => {
    if (active) {
      stopGuardian();
      return;
    }

    if (!supported) {
      setError("Voice not supported — use Chrome on Android with mic enabled");
      return;
    }

    setError("");
    setTranscript("");
    setInterim("");
    activeRef.current = true;
    setActive(true);

    const micOk = await startMicMonitor();
    if (!micOk) {
      activeRef.current = false;
      setActive(false);
      return;
    }

    await speak(
      "Hello! I'm your AI Voice Guardian. I'm here with you. Tell me how you're doing — I'm listening."
    );

    if (activeRef.current) startRecognition();
  };

  useEffect(() => () => stopGuardian(), [stopGuardian]);

  const statusText = error
    ? error
    : listening
      ? "Listening to your voice…"
      : speaking
        ? "Guardian is speaking…"
        : active
          ? "Connecting mic…"
          : "Tap to start fake-call companion";

  return (
    <div
      className={`rounded-2xl overflow-hidden transition-all duration-300 ${
        active
          ? "voice-card-active shadow-xl shadow-sheild/25"
          : "voice-card-idle"
      }`}
    >
      <button
        type="button"
        onClick={startGuardian}
        className="w-full p-5 flex items-center gap-4 text-left active:scale-[0.99] transition-transform"
      >
        {/* Mic orb */}
        <div className="relative flex-shrink-0">
          {active && (
            <>
              <motion.span
                className="absolute inset-0 rounded-full bg-sheild/30"
                animate={{ scale: [1, 1.6], opacity: [0.6, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
              <motion.span
                className="absolute inset-0 rounded-full bg-sheild/20"
                animate={{ scale: [1, 1.3], opacity: [0.5, 0] }}
                transition={{ duration: 1, repeat: Infinity, delay: 0.3 }}
              />
            </>
          )}
          <div
            className={`relative w-14 h-14 rounded-2xl flex items-center justify-center ${
              active
                ? "bg-gradient-to-br from-sheild to-purple-600 shadow-lg shadow-sheild/40"
                : "bg-gradient-to-br from-white/10 to-white/5 border border-white/15"
            }`}
          >
            {active ? (
              listening ? (
                <Mic className="w-7 h-7 text-white" />
              ) : speaking ? (
                <Volume2 className="w-7 h-7 text-white animate-pulse" />
              ) : (
                <Mic className="w-7 h-7 text-white/70" />
              )
            ) : (
              <Phone className="w-7 h-7 text-sheild" />
            )}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <p className="font-bold text-base">AI Voice Guardian</p>
            {active && (
              <span className="px-2 py-0.5 rounded-full bg-red-500/20 border border-red-500/40 text-red-300 text-[10px] font-bold uppercase tracking-wider">
                On Call
              </span>
            )}
          </div>
          <p className={`text-xs ${error ? "text-red-400" : "text-white/55"}`}>{statusText}</p>
        </div>

        <div
          className={`flex-shrink-0 px-4 py-2 rounded-xl font-bold text-xs tracking-wide ${
            active
              ? "bg-red-500/20 border border-red-500/40 text-red-300"
              : "btn-glow-purple"
          }`}
        >
          {active ? (
            <span className="flex items-center gap-1.5">
              <PhoneOff className="w-3.5 h-3.5" /> End
            </span>
          ) : (
            <span className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5" /> Start
            </span>
          )}
        </div>
      </button>

      {/* Live audio bars + transcript */}
      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-white/10"
          >
            <div className="px-5 pb-4 pt-3 space-y-3">
              {/* Waveform */}
              <div className="flex items-end justify-center gap-1 h-10">
                {Array.from({ length: 12 }).map((_, i) => (
                  <motion.div
                    key={i}
                    className="w-1.5 rounded-full bg-gradient-to-t from-sheild to-purple-400"
                    animate={{
                      height: listening
                        ? `${Math.max(4, (micLevel / 100) * 36 * (0.5 + Math.sin(i * 0.8) * 0.5))}px`
                        : "4px",
                    }}
                    transition={{ duration: 0.1 }}
                  />
                ))}
              </div>

              {/* Transcript display */}
              <div className="rounded-xl bg-black/30 border border-white/8 p-3 min-h-[52px]">
                <p className="text-[10px] text-white/35 uppercase tracking-widest mb-1">You said</p>
                {interim || transcript ? (
                  <p className="text-sm text-white/90">
                    {transcript && <span>{transcript} </span>}
                    {interim && <span className="text-sheild/80 italic">{interim}</span>}
                  </p>
                ) : (
                  <p className="text-sm text-white/35 italic">
                    {listening ? "Speak now — I'm hearing you…" : "Waiting for mic…"}
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
