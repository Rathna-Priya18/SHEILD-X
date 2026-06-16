import { query } from "../config/db.js";
import { findNearestPolice, getNearbyHotspots, calculateSafetyScore } from "../services/geo.service.js";
import { notifyCircle, notifyPolice } from "../services/notification.service.js";
import { hashEvidence, uploadMedia } from "../services/evidence.service.js";
import { redis } from "../config/redis.js";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

/**
 * ⭐ MAIN SOS TRIGGER - Orchestrates all 3 features:
 *  1. Alert trusted circle via SMS
 *  2. Alert nearest police station
 *  3. Auto-capture and store evidence
 */
export async function triggerSOS(req, res) {
  try {
    const { lat, lng, triggerType = "button" } = req.body;
    const userId = req.user.id;

    // Validate location
    if (!lat || !lng) {
      return res.status(400).json({ error: "Location required" });
    }

    // 1. Create SOS event
    const { rows: evRows } = await query(
      `INSERT INTO sos_events (user_id, location, trigger_type, severity_level)
       VALUES ($1, ST_GeogFromText($2), $3, $4)
       RETURNING *`,
      [userId, `POINT(${lng} ${lat})`, triggerType, 5]
    );
    const sos = evRows[0];
    console.log(`🚨 SOS Event Created: ${sos.id}`);

    // Cache SOS for quick retrieval
    await redis.setex(`sos:${sos.id}`, 3600, JSON.stringify({ status: "active", created: new Date() }));

    // Get user + trusted circle
    const { rows: userRows } = await query(`SELECT * FROM users WHERE id = $1`, [userId]);
    const user = userRows[0];
    const { rows: contacts } = await query(
      `SELECT * FROM trusted_circle WHERE user_id = $1 ORDER BY priority`,
      [userId]
    );

    // Live tracking link (use local app URL in development)
    const webBase = (process.env.WEB_URL || "http://localhost:5173").replace(/\/$/, "");
    const liveLink = `${webBase}/track/${sos.id}`;
    const googleMapsLink = `https://maps.google.com/?q=${lat},${lng}`;

    // 2. Prepare messages
    const groupMsg = `🚨 SOS ALERT!\n${user.name} needs help!\n📍 Location: ${googleMapsLink}\n👁️ Live Track: ${liveLink}\n🩸 Blood: ${user.blood_group || "N/A"}\n⏰ Time: ${new Date().toLocaleTimeString()}`;

    // 3. Find nearest police
    const station = await findNearestPolice(lat, lng);
    const policeMsg = `🚨 SHEILD EMERGENCY ALERT\n👤 Victim: ${user.name}\n📱 Phone: ${user.phone}\n📍 Location: ${googleMapsLink}\n🩸 Blood Group: ${user.blood_group || "N/A"}\n👁️ Live Feed: ${liveLink}\n⏰ Severity: CRITICAL`;

    // 4. Fire all notifications in parallel
    const [groupResult, policeResult] = await Promise.all([
      contacts.length > 0 ? notifyCircle(contacts, groupMsg, sos.id) : Promise.resolve([]),
      station ? notifyPolice(station, policeMsg, sos.id) : Promise.resolve(null),
    ]);

    // Store notification results
    if (contacts.length > 0) {
      for (const result of groupResult) {
        await query(
          `INSERT INTO notifications (user_id, sos_event_id, type, status, message, sent_at)
           VALUES ($1, $2, $3, $4, $5, now())`,
          [userId, sos.id, "sms", result.status, groupMsg]
        );
      }
    }

    res.status(201).json({
      sosId: sos.id,
      status: "active",
      severity: "CRITICAL",
      circleAlerts: groupResult.length,
      policeAlert: station ? { name: station.name, distance: `${(station.distance_m / 1000).toFixed(1)}km` } : null,
      liveTrackingUrl: liveLink,
      timestamp: new Date(),
      nextStep: "✅ Evidence capture + AI analysis in progress",
    });
  } catch (e) {
    console.error("SOS trigger error:", e);
    res.status(500).json({ error: e.message });
  }
}

/**
 * Upload and store evidence (photos, audio, video)
 * Implements tamper-proof storage with hashing
 */
export async function uploadEvidence(req, res) {
  try {
    const { sosId } = req.params;
    const { type, lat, lng } = req.body;

    // Validate evidence
    if (!sosId || !type) {
      return res.status(400).json({ error: "SOS ID and evidence type required" });
    }

    // Get buffer from file upload or base64
    let buffer;
    if (req.file) {
      buffer = req.file.buffer;
    } else if (req.body.base64) {
      buffer = Buffer.from(req.body.base64, "base64");
    } else {
      return res.status(400).json({ error: "No evidence media provided" });
    }

    // Calculate hash for tamper-proofing
    const hash = hashEvidence(buffer);

    // Upload to Cloudinary
    const uploadResult = await uploadMedia(buffer, type, sosId, { lat, lng });

    // Store evidence record
    const { rows } = await query(
      `INSERT INTO evidence (sos_event_id, type, media_url, sha256_hash, filesize_kb, geo, metadata)
       VALUES ($1, $2, $3, $4, $5, ST_GeogFromText($6), $7)
       RETURNING *`,
      [
        sosId,
        type,
        uploadResult.url,
        hash,
        Math.round(buffer.length / 1024),
        `POINT(${lng} ${lat})`,
        JSON.stringify({
          cloudinaryId: uploadResult.cloudinaryId,
          version: uploadResult.version,
          storage: uploadResult.storage || "cloudinary",
          localPath: uploadResult.localPath || null,
        }),
      ]
    );

    console.log(`📸 Evidence stored: ${rows[0].id}`);

    res.status(201).json({
      evidenceId: rows[0].id,
      type,
      url: uploadResult.url,
      hash,
      tamperProofHash: hash,
      filesize: `${Math.round(buffer.length / 1024)}KB`,
      message: "✅ Evidence secured with SHA-256 hash",
    });
  } catch (e) {
    console.error("Evidence upload error:", e);
    res.status(500).json({ error: e.message });
  }
}

/**
 * Get AI-generated incident summary
 * Calls ML service for intelligent analysis
 */
export async function getSummary(req, res) {
  try {
    const { sosId } = req.params;

    const { rows } = await query(
      `SELECT s.*, u.name, u.phone, u.blood_group,
        ST_Y(s.location::geometry) AS lat, 
        ST_X(s.location::geometry) AS lng,
        COUNT(e.id) as evidence_count
       FROM sos_events s
       JOIN users u ON s.user_id = u.id
       LEFT JOIN evidence e ON e.sos_event_id = s.id
       WHERE s.id = $1
       GROUP BY s.id, u.id`,
      [sosId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "SOS not found" });
    }

    const sos = rows[0];

    // Generate AI summary via ML service
    let summary = `Incident Summary: SOS triggered by ${sos.name} at coordinates ${sos.lat.toFixed(4)}, ${sos.lng.toFixed(4)}. Trigger: ${sos.trigger_type}. Evidence items: ${sos.evidence_count}.`;

    try {
      if (process.env.ML_SERVICE_URL) {
        const mlResponse = await axios.post(`${process.env.ML_SERVICE_URL}/incident-summary`, {
          name: sos.name,
          location: { lat: sos.lat, lng: sos.lng },
          trigger: sos.trigger_type,
          evidenceCount: sos.evidence_count,
          bloodGroup: sos.blood_group,
        });
        summary = mlResponse.data.summary;
      }
    } catch (mlError) {
      console.warn("ML service unavailable, using fallback summary");
    }

    // Store summary
    await query(`UPDATE sos_events SET ai_summary = $1 WHERE id = $2`, [summary, sosId]);

    res.json({
      sosId,
      summary,
      evidenceCount: sos.evidence_count,
      generatedAt: new Date(),
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

/**
 * Get all evidence for a specific SOS event
 */
export async function getEvidenceList(req, res) {
  try {
    const { sosId } = req.params;

    const { rows } = await query(
      `SELECT id, type, media_url, sha256_hash, filesize_kb, captured_at
       FROM evidence
       WHERE sos_event_id = $1
       ORDER BY captured_at DESC`,
      [sosId]
    );

    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

/**
 * Resolve/close SOS event
 */
export async function resolveSOS(req, res) {
  try {
    const { sosId } = req.params;
    const { status = "resolved", notes } = req.body;

    const { rows } = await query(
      `UPDATE sos_events
       SET status = $1, resolved_at = now(), resolved_by_user = true
       WHERE id = $2 AND user_id = $3
       RETURNING *`,
      [status, sosId, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "SOS not found or unauthorized" });
    }

    // Clear from cache
    await redis.del(`sos:${sosId}`);

    res.json({
      message: "✅ SOS resolved",
      sosId,
      status,
      resolvedAt: new Date(),
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

/**
 * Get SOS event details
 */
export async function getSOSDetails(req, res) {
  try {
    const { sosId } = req.params;

    const { rows } = await query(
      `SELECT s.*, u.name, u.phone, u.blood_group,
        ST_Y(s.location::geometry) AS lat,
        ST_X(s.location::geometry) AS lng
       FROM sos_events s
       JOIN users u ON s.user_id = u.id
       WHERE s.id = $1`,
      [sosId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "SOS not found" });
    }

    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

export default {
  triggerSOS,
  uploadEvidence,
  getSummary,
  getEvidenceList,
  resolveSOS,
  getSOSDetails,
};
