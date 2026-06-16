import axios from "axios";
import { query } from "../config/db.js";
import { findNearestPolice, calculateSafetyScore, getNearbyHotspots } from "../services/geo.service.js";
import dotenv from "dotenv";

dotenv.config();

/**
 * Calculate real-time safety score for location
 * Combines AI predictions with community reports
 */
export async function getSafetyScore(req, res) {
  try {
    const { lat, lng, hour } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ error: "Latitude and longitude required" });
    }

    // Get nearby hotspots
    const hotspots = await getNearbyHotspots(parseFloat(lat), parseFloat(lng), 2);

    // Calculate base score
    let score = await calculateSafetyScore(parseFloat(lat), parseFloat(lng), parseInt(hour || new Date().getHours()));

    // Try ML service for enhanced prediction
    try {
      if (process.env.ML_SERVICE_URL) {
        const mlResponse = await axios.post(`${process.env.ML_SERVICE_URL}/risk-score`, {
          lat: parseFloat(lat),
          lng: parseFloat(lng),
          hour: parseInt(hour || new Date().getHours()),
          hotspotsNearby: hotspots.length,
        });
        score = Math.round((score + mlResponse.data.safety_score) / 2); // Average with ML prediction
      }
    } catch (mlError) {
      console.warn("ML service unavailable, using fallback score");
    }

    const riskLevel = score < 40 ? "CRITICAL" : score < 60 ? "HIGH" : score < 80 ? "MODERATE" : "SAFE";
    const recommendation =
      riskLevel === "CRITICAL" ? "🚨 Stay in crowded areas. Consider ride-sharing." :
      riskLevel === "HIGH" ? "⚠️ Be alert. Avoid isolated paths." :
      riskLevel === "MODERATE" ? "⚡ Stay aware of surroundings." :
      "✅ Area is relatively safe.";

    res.json({
      safetyScore: score,
      riskLevel,
      recommendation,
      hotspots: hotspots.slice(0, 3),
      timestamp: new Date(),
    });
  } catch (e) {
    console.error("Safety score error:", e);
    res.status(500).json({ error: e.message });
  }
}

/**
 * Find nearest police station
 */
export async function nearestPolice(req, res) {
  try {
    const { lat, lng } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ error: "Location required" });
    }

    const station = await findNearestPolice(parseFloat(lat), parseFloat(lng), 1);

    if (!station) {
      return res.status(404).json({ error: "No police stations found" });
    }

    res.json({
      station: {
        id: station.id,
        name: station.name,
        phone: station.phone,
        jurisdiction: station.jurisdiction,
        distance: `${(station.distance_m / 1000).toFixed(2)}km`,
        distanceMeters: Math.round(station.distance_m),
      },
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

/**
 * Get community safety heatmap
 * Shows recent danger reports crowdsourced from users
 */
export async function heatmap(req, res) {
  try {
    const { minLat, maxLat, minLng, maxLng } = req.query;

    let query_sql = `
      SELECT id, category, description, risk_weight, upvotes,
        ST_Y(location::geometry) AS lat, 
        ST_X(location::geometry) AS lng,
        created_at
      FROM community_reports
      WHERE created_at > now() - interval '30 days'
    `;

    const params = [];

    // Add bounding box filter if provided
    if (minLat && maxLat && minLng && maxLng) {
      query_sql += ` AND ST_Contains(
        ST_MakeEnvelope($1, $2, $3, $4, 4326)::geography,
        location
      )`;
      params.push(minLng, minLat, maxLng, maxLat);
    }

    query_sql += ` ORDER BY created_at DESC LIMIT 500`;

    const { rows } = await query(query_sql, params);

    res.json({
      reports: rows,
      count: rows.length,
      timestamp: new Date(),
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

/**
 * Submit community danger report
 */
export async function reportDanger(req, res) {
  try {
    const { lat, lng, category, description, imageUrl } = req.body;

    if (!lat || !lng || !category) {
      return res.status(400).json({ error: "Location and category required" });
    }

    const { rows } = await query(
      `INSERT INTO community_reports (user_id, location, category, description, image_url)
       VALUES ($1, ST_GeogFromText($2), $3, $4, $5)
       RETURNING *`,
      [req.user?.id || null, `POINT(${lng} ${lat})`, category, description, imageUrl]
    );

    res.status(201).json({
      reportId: rows[0].id,
      message: "✅ Danger report submitted. Thank you for keeping the community safe!",
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

/**
 * Get nearby police stations
 */
export async function nearbyPoliceStations(req, res) {
  try {
    const { lat, lng, radius = 5 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ error: "Location required" });
    }

    const { rows } = await query(
      `SELECT id, name, phone, jurisdiction, email,
        ST_Y(location::geometry) AS lat,
        ST_X(location::geometry) AS lng,
        ST_Distance(location::geography, ST_GeogFromText($1)::geography) AS distance_m
       FROM police_stations
       WHERE ST_DWithin(location::geography, ST_GeogFromText($1), $2)
       ORDER BY distance_m ASC`,
      [`POINT(${lng} ${lat})`, radius * 1000]
    );

    res.json(
      rows.map((r) => ({
        ...r,
        distance: `${(r.distance_m / 1000).toFixed(2)}km`,
      }))
    );
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

export default { getSafetyScore, nearestPolice, heatmap, reportDanger, nearbyPoliceStations };
