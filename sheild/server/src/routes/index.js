import { Router } from "express";
import multer from "multer";
import { register, login, getProfile, updateProfile, logout } from "../controllers/auth.controller.js";
import { getCircle, addContact, updateContact, deleteContact } from "../controllers/circle.controller.js";
import {
  triggerSOS,
  uploadEvidence,
  getSummary,
  getEvidenceList,
  resolveSOS,
  getSOSDetails,
} from "../controllers/sos.controller.js";
import {
  getSafetyScore,
  nearestPolice,
  heatmap,
  reportDanger,
  nearbyPoliceStations,
} from "../controllers/safety.controller.js";
import { authMiddleware, optionalAuth } from "../middleware/auth.js";

const router = Router();
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});

// ============ AUTH ============
router.post("/auth/register", register);
router.post("/auth/login", login);
router.get("/auth/profile", authMiddleware, getProfile);
router.put("/auth/profile", authMiddleware, updateProfile);
router.post("/auth/logout", authMiddleware, logout);

// ============ TRUSTED CIRCLE ============
router.get("/circle", authMiddleware, getCircle);
router.post("/circle", authMiddleware, addContact);
router.put("/circle/:id", authMiddleware, updateContact);
router.delete("/circle/:id", authMiddleware, deleteContact);

// ============ SOS (MAIN FEATURE) ============
router.post("/sos/trigger", authMiddleware, triggerSOS);
router.post("/sos/:sosId/evidence", authMiddleware, upload.single("media"), uploadEvidence);
router.get("/sos/:sosId/summary", optionalAuth, getSummary);
router.get("/sos/:sosId/evidence", optionalAuth, getEvidenceList);
router.get("/sos/:sosId", optionalAuth, getSOSDetails);
router.post("/sos/:sosId/resolve", authMiddleware, resolveSOS);

// ============ SAFETY FEATURES ============
router.get("/safety/score", optionalAuth, getSafetyScore);
router.get("/police/nearest", optionalAuth, nearestPolice);
router.get("/police/nearby", optionalAuth, nearbyPoliceStations);
router.get("/safety/heatmap", optionalAuth, heatmap);
router.post("/safety/report", optionalAuth, reportDanger);

export default router;
