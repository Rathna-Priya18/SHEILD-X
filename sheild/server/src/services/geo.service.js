import { query } from "../config/db.js";

/**
 * Find nearest police station using PostGIS spatial queries
 * Uses ST_Distance for accurate geographic distance calculation
 */
export async function findNearestPolice(lat, lng, limit = 5) {
  try {
    const sql = `
      SELECT 
        id, name, phone, jurisdiction, email,
        ST_Distance(location::geography, ST_GeogFromText($1)::geography) AS distance_m
      FROM police_stations
      WHERE location IS NOT NULL
      ORDER BY location <-> ST_GeogFromText($1)
      LIMIT $2;
    `;

    const point = `POINT(${lng} ${lat})`;
    const { rows } = await query(sql, [point, limit]);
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
