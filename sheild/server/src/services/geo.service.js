import axios from "axios";
import { query } from "../config/db.js";

/**
 * Fetch real-world local police stations using OpenStreetMap's Overpass API
 * and seed them into the PostGIS database.
 */
async function fetchAndSeedLocalPolice(lat, lng) {
  try {
    const overpassUrl = `https://overpass-api.de/api/interpreter?data=%5Bout%3Ajson%5D%3Bnode%28around%3A15000%2C${lat}%2C${lng}%29%5Bamenity%3Dpolice%5D%3Bout%3B`;
    const response = await axios.get(overpassUrl, {
      headers: {
        "User-Agent": "SHEILD-Safety-App/1.0 (contact: support@sheild.safe)",
        "Accept": "application/json"
      },
      timeout: 4000
    });

    if (response.data && response.data.elements) {
      for (const element of response.data.elements) {
        const name = element.tags.name || element.tags["name:en"] || "Local Police Station";
        const phone = element.tags.phone || element.tags["contact:phone"] || "+91100";
        const jurisdiction = element.tags.operator || element.tags.authority || "Local Police";
        const email = element.tags.email || null;
        const stationLat = element.lat;
        const stationLng = element.lon;

        // Check if name already exists in database
        const existCheck = await query(`SELECT id FROM police_stations WHERE name = $1 LIMIT 1`, [name]);
        if (existCheck.rows.length === 0) {
          await query(
            `INSERT INTO police_stations (name, phone, location, jurisdiction, email)
             VALUES ($1, $2, ST_GeogFromText($3), $4, $5)`,
            [name, phone, `POINT(${stationLng} ${stationLat})`, jurisdiction, email]
          );
        }
      }
    }
  } catch (error) {
    console.error("Failed to fetch local police stations from Overpass:", error.message);
  }
}

/**
 * Find nearest police station using PostGIS spatial queries.
 * Dynamically queries OSM if closest seeded station is too far (> 15km).
 */
export async function findNearestPolice(lat, lng, limit = 5) {
  try {
    const point = `POINT(${lng} ${lat})`;
    const sql = `
      SELECT 
        id, name, phone, jurisdiction, email,
        ST_Distance(location::geography, ST_GeogFromText($1)::geography) AS distance_m
      FROM police_stations
      WHERE location IS NOT NULL
      ORDER BY location <-> ST_GeogFromText($1)
      LIMIT $2;
    `;

    let { rows } = await query(sql, [point, limit]);

    // If no stations or closest is further than 15km, dynamically populate from OSM
    if (rows.length === 0 || rows[0].distance_m > 15000) {
      await fetchAndSeedLocalPolice(lat, lng);
      const result = await query(sql, [point, limit]);
      rows = result.rows;
    }

    return rows.length > 0 ? rows[0] : null;
  } catch (e) {
    console.error("Error finding police station:", e.message);
    return null;
  }
}

/**
 * Get nearby danger hotspots
 */
export async function getNearbyHotspots(lat, lng, radiusKm = 2) {
  try {
    const sql = `
      SELECT 
        id, category, description, risk_weight,
        ST_Y(location::geometry) AS lat,
        ST_X(location::geometry) AS lng,
        ST_Distance(location::geography, ST_GeogFromText($1)::geography) AS distance_m
      FROM community_reports
      WHERE ST_DWithin(location::geography, ST_GeogFromText($1), $2)
      AND created_at > now() - interval '30 days'
      ORDER BY risk_weight DESC, distance_m ASC
      LIMIT 20;
    `;

    const point = `POINT(${lng} ${lat})`;
    const { rows } = await query(sql, [point, radiusKm * 1000]);
    return rows;
  } catch (e) {
    console.error("Error getting hotspots:", e.message);
    return [];
  }
}

/**
 * Calculate safety score based on location & time
 */
export async function calculateSafetyScore(lat, lng, hour) {
  try {
    let score = 75;

    // Time-of-day penalty
    if (hour >= 22 || hour <= 5) score -= 25;
    else if (hour >= 18 && hour <= 22) score -= 12;

    // Check for nearby incidents
    const hotspots = await getNearbyHotspots(lat, lng, 1);
    if (hotspots.length > 0) {
      const avgRisk = hotspots.reduce((sum, h) => sum + h.risk_weight, 0) / hotspots.length;
      score -= Math.min(avgRisk * 15, 30);
    }

    return Math.max(5, Math.min(100, score));
  } catch (e) {
    console.error("Error calculating safety score:", e.message);
    return 70;
  }
}

export default {
  findNearestPolice,
  getNearbyHotspots,
  calculateSafetyScore,
};
