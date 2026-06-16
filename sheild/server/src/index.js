import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { createServer } from "http";
import { Server } from "socket.io";
import routes from "./routes/index.js";
import { initSocket } from "./socket.js";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// ============ MIDDLEWARE ============
app.use(cors({
  origin: (origin, callback) => callback(null, true),
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true,
}));

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Serve locally stored evidence photos
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// ============ HEALTH CHECK ============
app.get("/health", (req, res) => {
  res.json({
    status: "✅ SHEILD API live 🛡️",
    timestamp: new Date(),
    uptime: process.uptime(),
  });
});

// ============ API ROUTES ============
app.use("/api", routes);

// ============ ERROR HANDLER ============
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(500).json({
    error: "Internal server error",
    message: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

// ============ NOT FOUND ============
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// ============ SOCKET.IO ============
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => callback(null, true),
    methods: ["GET", "POST"],
    credentials: true,
  },
  transports: ["websocket", "polling"],
});

initSocket(io);

// ============ START SERVER ============
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║  🛡️  SHEILD SERVER RUNNING             ║
║  Port: ${PORT}                          ║
║  Environment: ${process.env.NODE_ENV || "development"}              ║
║  Status: ✅ Ready to defend             ║
╚════════════════════════════════════════╝
  `);
});

export default server;
