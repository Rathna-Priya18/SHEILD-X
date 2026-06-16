import { io } from "socket.io-client";

const getSocketURL = () => {
  if (window.location.hostname.includes("serveousercontent.com")) {
    return "https://c7793ffeb151a596-27-62-18-1.serveousercontent.com";
  }
  if (window.location.hostname.includes("loca.lt")) {
    return "https://deep-jeans-think.loca.lt";
  }
  return import.meta.env.VITE_SOCKET_URL ||
    (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");
};

const SOCKET_URL = getSocketURL();

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
    });
  }
  return socket;
}

export function emitLocationUpdate({ sosId, tripId, lat, lng }) {
  const s = getSocket();
  if (s.connected) {
    s.emit("location:update", { sosId, tripId, lat, lng });
  }
}

export function joinTracking(sosId) {
  getSocket().emit("track:join", sosId);
}

export function leaveTracking(sosId) {
  getSocket().emit("track:leave", sosId);
}

export default getSocket;
