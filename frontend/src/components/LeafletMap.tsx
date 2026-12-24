"use client";

import React, { useEffect, useRef } from "react";

export interface MapMarker {
  id: string | number;
  title: string;
  lat: number;
  lng: number;
  subtitle?: string;
  href?: string;
  color?: string;
}

export function LeafletMap({
  markers,
  center = [26.9124, 75.7873],
  zoom = 12,
  heightClass = "h-[360px]",
  routePoints,
}: {
  markers: MapMarker[];
  center?: [number, number];
  zoom?: number;
  heightClass?: string;
  routePoints?: [number, number][];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const L = (await import("leaflet")).default;
      if (!mounted || !containerRef.current) return;

      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView(center, zoom);
      mapRef.current = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 18,
      }).addTo(map);

      const bounds: [number, number][] = [];
      markers.forEach((m, idx) => {
        if (!Number.isFinite(m.lat) || !Number.isFinite(m.lng)) return;
        bounds.push([m.lat, m.lng]);
        const bg = m.color || "#FF3038";
        const icon = L.divIcon({
          className: "",
          html: `<div class="fe-map-pin" style="width:30px;height:30px;background:${bg};">${markers.length <= 15 ? idx + 1 : "•"}</div>`,
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        });
        const marker = L.marker([m.lat, m.lng], { icon }).addTo(map);
        const linkHtml = m.href
          ? `<br/><a href="${m.href}" style="color:#FF3038;font-weight:700;text-decoration:none;">View Details →</a>`
          : "";
        marker.bindPopup(
          `<div style="min-width:150px;font-family:sans-serif;"><strong style="color:#171717;">${m.title}</strong>${
            m.subtitle ? `<div style="font-size:12px;color:#71717A;margin-top:2px;">${m.subtitle}</div>` : ""
          }${linkHtml}</div>`
        );
      });

      if (routePoints && routePoints.length >= 2) {
        L.polyline(routePoints, { color: "#FF3038", weight: 4, opacity: 0.85, dashArray: "6 6" }).addTo(map);
      }

      if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
      }
    })();

    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [JSON.stringify(markers), center[0], center[1], zoom, JSON.stringify(routePoints)]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-[20px] border border-surface-border bg-surface-subtle overflow-hidden`}
    />
  );
}
