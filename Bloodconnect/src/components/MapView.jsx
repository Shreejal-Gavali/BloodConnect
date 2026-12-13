import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";

const CITY_COORDS = {
  pune: [18.5204, 73.8567],
  mumbai: [19.076, 72.8777],
  delhi: [28.6139, 77.209],
  "new delhi": [28.6139, 77.209],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  hyderabad: [17.385, 78.4867],
  chennai: [13.0827, 80.2707],
  kolkata: [22.5726, 88.3639],
  ahmedabad: [23.0225, 72.5714],
  nagpur: [21.1458, 79.0882],
  nashik: [19.9975, 73.7898],
  jaipur: [26.9124, 75.7873],
  surat: [21.1702, 72.8311]
};

export function resolveCoords(item, index = 0) {
  if (item.lat && item.lng) {
    return [Number(item.lat), Number(item.lng)];
  }
  const key = (item.city || "").trim().toLowerCase();
  const base = CITY_COORDS[key] || [18.5204, 73.8567];
  // Small offset so multiple pins in the same city remain visible
  const angle = (index * 137.5 * Math.PI) / 180;
  const r = 0.008 * ((index % 5) + 1);
  return [
    Number((base[0] + Math.sin(angle) * r).toFixed(5)),
    Number((base[1] + Math.cos(angle) * r).toFixed(5))
  ];
}

export default function MapView({ lat, lng, label, onPick, markers, height }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const [searchText, setSearchText] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current).setView([lat || 18.5204, lng || 73.8567], 11);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);

    if (onPick) {
      map.on("click", (e) => {
        onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      });
    }

    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 120);

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (markers) {
      const bounds = [];
      markers.forEach((m) => {
        if (!m.lat || !m.lng) return;
        const pos = [Number(m.lat), Number(m.lng)];
        bounds.push(pos);
        const pin = L.circleMarker(pos, {
          radius: 9,
          color: "#ffffff",
          weight: 2,
          fillColor: m.color || "#e53935",
          fillOpacity: 0.92
        }).addTo(layer);
        if (m.popup) pin.bindPopup(m.popup);
      });

      if (bounds.length === 1) map.setView(bounds[0], 13);
      else if (bounds.length > 1) map.fitBounds(bounds, { padding: [35, 35], maxZoom: 13 });
      return;
    }

    if (lat && lng) {
      const pos = [Number(lat), Number(lng)];
      const pin = L.circleMarker(pos, {
        radius: 9,
        color: "#ffffff",
        weight: 2,
        fillColor: "#e53935",
        fillOpacity: 0.95
      }).addTo(layer);
      if (label) pin.bindPopup(label).openPopup();
      map.setView(pos, 14);
    }
  }, [lat, lng, label, markers]);

  function useMyLocation() {
    if (!navigator.geolocation) {
      setStatusMsg("Geolocation not supported.");
      return;
    }
    setStatusMsg("Getting location...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newLat = Number(pos.coords.latitude.toFixed(6));
        const newLng = Number(pos.coords.longitude.toFixed(6));
        setStatusMsg("");
        if (onPick) onPick(newLat, newLng);
      },
      () => setStatusMsg("Location blocked. Click on the map instead.")
    );
  }

  async function searchPlace() {
    if (!searchText.trim()) return;
    setStatusMsg("Searching...");
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(searchText)}`
      );
      const data = await res.json();
      if (!data.length) {
        setStatusMsg("Place not found. Click directly on the map.");
        return;
      }
      setStatusMsg("");
      if (onPick) onPick(Number(Number(data[0].lat).toFixed(6)), Number(Number(data[0].lon).toFixed(6)));
    } catch {
      setStatusMsg("Search failed. Click directly on the map.");
    }
  }

  return (
    <div className="map-wrap">
      {onPick && (
        <div className="btn-row" style={{ marginTop: 0, marginBottom: 8 }}>
          <input
            style={{ flex: 1, minWidth: 140 }}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search place or city..."
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                searchPlace();
              }
            }}
          />
          <button type="button" className="outline small" onClick={searchPlace}>Find</button>
          <button type="button" className="secondary small" onClick={useMyLocation}>My Location</button>
        </div>
      )}
      {statusMsg && <div className="muted" style={{ marginBottom: 4 }}>{statusMsg}</div>}
      <div ref={containerRef} className="map-box" style={height ? { minHeight: height, height } : undefined} />
    </div>
  );
}
