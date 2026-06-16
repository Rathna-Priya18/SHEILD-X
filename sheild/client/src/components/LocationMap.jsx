import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Circle, Popup, useMap } from "react-leaflet";
import L from "leaflet";

const userIcon = new L.DivIcon({
  className: "",
  html: `<div style="width:18px;height:18px;background:#7C3AED;border:3px solid white;border-radius:50%;box-shadow:0 0 12px rgba(124,58,237,0.8)"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const policeIcon = new L.DivIcon({
  className: "",
  html: `<div style="width:14px;height:14px;background:#3B82F6;border:2px solid white;border-radius:3px;box-shadow:0 2px 8px rgba(59,130,246,0.6)"></div>`,
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

function Recenter({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom(), { animate: true });
  }, [lat, lng, map]);
  return null;
}

export default function LocationMap({ position, police = [], hotspots = [], height = "200px" }) {
  const { lat, lng } = position;

  return (
    <div className="rounded-2xl overflow-hidden border border-white/10 shadow-lg" style={{ height }}>
      <MapContainer
        center={[lat, lng]}
        zoom={14}
        style={{ height: "100%", width: "100%" }}
        zoomControl={false}
        attributionControl={false}
      >
        <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
        <Recenter lat={lat} lng={lng} />
        <Marker position={[lat, lng]} icon={userIcon}>
          <Popup>You are here</Popup>
        </Marker>
        {police.map((p) =>
          p.lat && p.lng ? (
            <Marker key={p.id} position={[p.lat, p.lng]} icon={policeIcon}>
              <Popup>
                <strong>{p.name}</strong>
                <br />
                {p.distance}
              </Popup>
            </Marker>
          ) : null
        )}
        {hotspots.map((h) =>
          h.lat && h.lng ? (
            <Circle
              key={h.id}
              center={[h.lat, h.lng]}
              radius={80}
              pathOptions={{ color: "#FF4D6D", fillColor: "#FF4D6D", fillOpacity: 0.25, weight: 1 }}
            />
          ) : null
        )}
      </MapContainer>
    </div>
  );
}
