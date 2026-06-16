import { redis } from "./config/redis.js";

export function initSocket(io) {
  io.on("connection", (socket) => {
    console.log("🔌 Client connected:", socket.id);

    // ============ LIVE LOCATION TRACKING ============
    socket.on("location:update", async (data) => {
      const { sosId, tripId, lat, lng } = data;
      const trackKey = sosId || tripId;

      if (trackKey) {
        await redis.setex(
          `location:${trackKey}`,
          60,
          JSON.stringify({ lat, lng, timestamp: Date.now() })
        );
        io.to(`track:${trackKey}`).emit("location:live", { lat, lng, timestamp: Date.now() });
      }
    });

    socket.on("track:join", (sosId) => {
      socket.join(`track:${sosId}`);
      console.log(`📍 User tracking SOS: ${sosId}`);
    });

    socket.on("track:leave", (sosId) => {
      socket.leave(`track:${sosId}`);
    });

    // ============ EMERGENCY BROADCAST ============
    socket.on("emergency:broadcast", async (data) => {
      const { sosId, message, severity } = data;
      io.to(`track:${sosId}`).emit("emergency:alert", {
        sosId,
        message,
        severity,
        timestamp: new Date(),
      });
      console.log(`🚨 Emergency broadcast for ${sosId}`);
    });

    // ============ VOICE CALL SIM ============
    socket.on("voice:fake-call", (data) => {
      io.to(socket.id).emit("voice:incoming-call", {
        from: "SHEILD Guardian",
        message: "Fake call - You appear busy!",
      });
    });

    // ============ SOS STATUS UPDATES ============
    socket.on("sos:status-update", async (data) => {
      const { sosId, status } = data;
      io.to(`track:${sosId}`).emit("sos:status-changed", { sosId, status });
    });

    socket.on("disconnect", () => {
      console.log("❌ Client disconnected:", socket.id);
    });
  });
}

export default initSocket;
