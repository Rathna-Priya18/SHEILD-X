import { useState, useEffect, useCallback } from "react";

const DEFAULT_FALLBACK = { lat: 12.9716, lng: 77.5946 };

const GEO_ERRORS = {
  1: "Location permission denied. Tap 'Enable GPS' and allow location in your browser.",
  2: "Location unavailable. Turn on location services on your device.",
  3: "Location timed out. Move near a window or try again.",
};

export function useGeolocation() {
  const [position, setPosition] = useState(null);
  const [accuracy, setAccuracy] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [permissionState, setPermissionState] = useState("prompt");

  const applyPosition = useCallback((coords) => {
    setPosition({ lat: coords.latitude, lng: coords.longitude });
    setAccuracy(coords.accuracy ?? null);
    setStatus("live");
    setError("");
  }, []);

  const handleError = useCallback((err, useFallback = true) => {
    const message = GEO_ERRORS[err.code] || err.message;
    setError(message);
    setStatus(err.code === 1 ? "denied" : "fallback");
    if (useFallback) {
      setPosition((prev) => prev ?? DEFAULT_FALLBACK);
    }
  }, []);

  const updatePermission = useCallback(async () => {
    if (!navigator.permissions) return;
    try {
      const status = await navigator.permissions.query({ name: "geolocation" });
      setPermissionState(status.state);
      status.onchange = () => setPermissionState(status.state);
    } catch {
      // ignore unsupported permission query on some browsers
    }
  }, []);

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus("unavailable");
      setError("Geolocation is not supported in this browser.");
      setPosition(DEFAULT_FALLBACK);
      return;
    }

    // If the permission was explicitly denied, avoid calling getCurrentPosition
    // since most browsers will not re-prompt. Guide the user to change settings instead.
    if (permissionState === "denied") {
      setStatus("denied");
      setError("GPS permission denied. Open browser location settings to allow access.");
      setPosition((prev) => prev ?? DEFAULT_FALLBACK);
      return;
    }

    setStatus("loading");
    setError("");

    navigator.geolocation.getCurrentPosition(
      (pos) => applyPosition(pos.coords),
      (err) => handleError(err),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }, [applyPosition, handleError]);

  const openLocationSettings = useCallback(() => {
    try {
      const ua = navigator.userAgent || "";
      if (/Edg\//.test(ua)) {
        window.open("edge://settings/content/location", "_blank");
        return;
      }
      if (/Chrome\//.test(ua) || /Chromium\//.test(ua)) {
        window.open("chrome://settings/content/location", "_blank");
        return;
      }
      if (/Firefox\//.test(ua)) {
        window.open("about:preferences#privacy", "_blank");
        return;
      }
      // Fallback: open a help page that instructs how to change location permissions
      window.open("https://www.google.com/search?q=how+to+enable+location+services+in+browser", "_blank");
    } catch (e) {
      // ignore
    }
  }, []);

  useEffect(() => {
    updatePermission();
    requestLocation();
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => applyPosition(pos.coords),
      (err) => {
        if (err.code === 1) handleError(err, false);
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 3000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [applyPosition, handleError, requestLocation, updatePermission]);

  const displayPosition = position ?? DEFAULT_FALLBACK;

  return {
    position: displayPosition,
    accuracy,
    status,
    error,
    permissionState,
    isLive: status === "live",
    isLoading: status === "loading" && !position,
    requestLocation,
    openLocationSettings,
  };
}
