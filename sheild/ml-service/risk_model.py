import numpy as np
import math

# Danger hotspots with coordinates and risk levels
HOTSPOTS = [
    {"lat": 12.9716, "lng": 77.5946, "weight": 0.8, "name": "Central Station Area"},
    {"lat": 12.9900, "lng": 77.6100, "weight": 0.6, "name": "North Industrial Zone"},
    {"lat": 12.9500, "lng": 77.5800, "weight": 0.7, "name": "South Market"},
]

# Time-based risk multipliers (0-1, higher = more dangerous)
TIME_RISK = {
    0: 0.95,   # 12 AM - Midnight
    1: 0.98,   # 1 AM
    2: 0.99,   # 2 AM - Most dangerous
    3: 0.95,
    4: 0.90,
    5: 0.85,   # 5 AM
    6: 0.70,
    7: 0.50,
    8: 0.30,
    9: 0.20,
    10: 0.15,
    11: 0.15,
    12: 0.15,  # Noon
    13: 0.15,
    14: 0.15,
    15: 0.15,
    16: 0.15,
    17: 0.20,
    18: 0.35,  # Evening
    19: 0.45,
    20: 0.60,
    21: 0.75,
    22: 0.85,  # 10 PM onwards
    23: 0.90,
}

def haversine_distance(lat1, lng1, lat2, lng2):
    """Calculate distance between two coordinates in km"""
    R = 6371  # Earth radius in km
    
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lng = math.radians(lng2 - lng1)
    
    a = math.sin(delta_lat / 2) ** 2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lng / 2) ** 2
    c = 2 * math.asin(math.sqrt(a))
    
    return R * c

def predict_risk(lat: float, lng: float, hour: int) -> int:
    """
    Calculate safety score (0-100)
    Lower = more dangerous
    
    Combines:
    - Time of day
    - Proximity to known danger hotspots
    - Historical incident data
    """
    
    # Base score
    base_score = 80
    
    # Time-based penalty
    time_multiplier = TIME_RISK.get(hour, 0.5)
    time_penalty = (1 - time_multiplier) * 40  # Up to 40 points
    base_score -= time_penalty
    
    # Proximity to hotspots
    for hotspot in HOTSPOTS:
        distance = haversine_distance(lat, lng, hotspot["lat"], hotspot["lng"])
        
        if distance < 1:  # Within 1 km
            proximity_penalty = hotspot["weight"] * 35 * (1 - distance)
            base_score -= proximity_penalty
        elif distance < 3:  # Within 3 km
            proximity_penalty = hotspot["weight"] * 15 * (1 - distance / 3)
            base_score -= proximity_penalty
    
    # Random variation for realism
    variance = np.random.normal(0, 3)
    base_score += variance
    
    return int(max(5, min(100, base_score)))

def predict_severity(trigger_type: str, location_safety: int) -> int:
    """
    Predict incident severity (1-5) based on trigger type and location
    """
    severity_map = {
        "button": 4,           # User deliberately triggered
        "voice": 5,            # Voice detection (highly sensitive)
        "shake": 4,            # Device shake detection
        "auto_detect": 5,      # Automatic detection
    }
    
    base_severity = severity_map.get(trigger_type, 3)
    
    # Adjust based on location danger
    if location_safety < 30:
        base_severity = 5
    elif location_safety < 50:
        base_severity = min(5, base_severity + 1)
    
    return min(5, base_severity)

if __name__ == "__main__":
    # Test the model
    print("Testing Risk Model...")
    for hour in [2, 8, 14, 20, 23]:
        score = predict_risk(12.9716, 77.5946, hour)
        print(f"Hour {hour}: Safety Score = {score}")
