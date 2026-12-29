"use client";
import { useEffect, useRef, useState } from "react";
import type { Map as MLMap, Marker, GeoJSONSource, StyleSpecification } from "maplibre-gl";
import type { LatLng } from "@/lib/types";

export type Pin = LatLng & { id: string; label: string; title: string; tone: string };
type Lib = typeof import("maplibre-gl");

const STYLE = "https://tiles.openfreemap.org/styles/liberty";

async function loadStyle(threeD: boolean): Promise<StyleSpecification> {
  const res = await fetch(STYLE);
  if (!res.ok) throw new Error("style");
  const style: StyleSpecification = await res.json();
  if (!threeD) return style;
  style.sources.aerial = {
    type: "raster", tileSize: 256, maxzoom: 16, attribution: "Imagery: USGS The National Map",
    tiles: ["https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}"],
  };
  const firstSymbol = style.layers.findIndex((l) => l.type === "symbol");
  style.layers.splice(firstSymbol, 0, { id: "aerial", type: "raster", source: "aerial", layout: { visibility: "none" } });
  style.layers = style.layers.map((l) =>
    l.type === "fill-extrusion"
      ? { ...l, minzoom: 13, paint: { ...l.paint, "fill-extrusion-color": "#d9d2c5", "fill-extrusion-opacity": 0.92,
          "fill-extrusion-height": ["max", 6, ["to-number", ["get", "render_height"], 6]] } }
      : l);
  style.sky = { "sky-color": "#7fb4e0", "horizon-color": "#e8f1f5", "fog-color": "#e8f1f5", "sky-horizon-blend": 0.6, "horizon-fog-blend": 0.6, "fog-ground-blend": 0.8 };
  return style;
}

export default function MapView({ center, pins, selected, onSelect, route, threeD = false, label }: {
  center: LatLng; pins: Pin[]; selected: string | null; onSelect: (id: string) => void;
  route?: number[][] | null; threeD?: boolean; label: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<{ m: MLMap; lib: Lib } | null>(null);
  const [failed, setFailed] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const [aerial, setAerial] = useState(false);
  const [orbit, setOrbit] = useState(false);
  const markers = useRef(new Map<string, Marker>());
  const pick = useRef(onSelect);
  const init = useRef({ center, pins });
  useEffect(() => { pick.current = onSelect; });

  useEffect(() => {
    let m: MLMap | undefined, dead = false;
    const store = markers.current;
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      try {
        const [lib, style] = await Promise.all([import("maplibre-gl"), loadStyle(threeD)]);
        if (dead || !box.current) return;
        lib.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
        const { center: c, pins: ps } = init.current;
        const bounds = new lib.LngLatBounds([c.lng, c.lat], [c.lng, c.lat]);
        ps.forEach((p) => bounds.extend([p.lng, p.lat]));
        const mm = new lib.Map({
          container: box.current, style, center: [c.lng, c.lat], zoom: 14.5,
          pitch: threeD ? 62 : 0, bearing: threeD ? -25 : 0, maxPitch: threeD ? 80 : 0,
          cooperativeGestures: true, pixelRatio: Math.min(window.devicePixelRatio, threeD ? 1.5 : 2), attributionControl: { compact: true },
        });
        m = mm;
        mm.addControl(new lib.NavigationControl({ visualizePitch: threeD }), "top-right");
        mm.addControl(new lib.FullscreenControl({ container: wrap.current! }), "top-right");
        mm.once("styledata", () => { if (!dead) setDrawn(true); });
        mm.on("load", () => {
          if (dead) return;
          mm.addSource("route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
          mm.addLayer({ id: "route-casing", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#fff", "line-width": 9 } });
          mm.addLayer({ id: "route-line", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#0b6e8a", "line-width": 5 } });
          if (ps.length) mm.fitBounds(bounds, { padding: 60, duration: 0, maxZoom: 16, pitch: threeD ? 62 : 0, bearing: threeD ? -25 : 0 });
          const home = document.createElement("div");
          home.className = "pin pin-home"; home.textContent = "★"; home.title = "Subject property";
          home.setAttribute("aria-label", "Subject property");
          new lib.Marker({ element: home }).setLngLat([c.lng, c.lat]).addTo(mm);
          setMap({ m: mm, lib });
        });
      } catch { if (!dead) setFailed(true); }
    }, { rootMargin: "400px" });
    io.observe(box.current!);
    return () => { dead = true; io.disconnect(); store.clear(); m?.remove(); };
  }, [threeD]);

  const pinKey = pins.map((p) => p.id).join(",");
  const pinsRef = useRef(pins);
  useEffect(() => { pinsRef.current = pins; });
  useEffect(() => {
    if (!map) return;
    markers.current.forEach((k) => k.remove());
    markers.current.clear();
    for (const p of pinsRef.current) {
      const el = document.createElement("button");
      el.type = "button"; el.className = `pin pin-${p.tone}`; el.textContent = p.label;
      el.title = p.title; el.setAttribute("aria-label", p.title);
      el.addEventListener("click", (e) => { e.stopPropagation(); pick.current(p.id); });
      markers.current.set(p.id, new map.lib.Marker({ element: el, anchor: threeD ? "bottom" : "center" }).setLngLat([p.lng, p.lat]).addTo(map.m));
    }
  }, [map, pinKey, threeD]);

  useEffect(() => {
    if (!map) return;
    const { m, lib } = map;
    markers.current.forEach((k, id) => k.getElement().classList.toggle("on", id === selected));
    (m.getSource("route") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: route ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: route } }] : [],
    });
    const p = pinsRef.current.find((x) => x.id === selected);
    if (!p) {
      if (!threeD && pinsRef.current.length) {
        const c = init.current.center;
        const b = new lib.LngLatBounds([c.lng, c.lat], [c.lng, c.lat]);
        pinsRef.current.forEach((x) => b.extend([x.lng, x.lat]));
        m.fitBounds(b, { padding: 60, maxZoom: 16, duration: 700 });
      }
      return;
    }
    if (threeD) {
      m.flyTo({ center: [p.lng, p.lat], zoom: 16.6, pitch: 65, bearing: m.getBearing() + 40, duration: 2200, essential: true });
    } else {
      const c = init.current.center;
      const b = new lib.LngLatBounds([c.lng, c.lat], [c.lng, c.lat]).extend([p.lng, p.lat]);
      route?.forEach(([x, y]) => b.extend([x, y]));
      m.fitBounds(b, { padding: 70, maxZoom: 16.5, duration: 900 });
    }
  }, [map, selected, route, pinKey, threeD]);

  useEffect(() => {
    if (map && threeD) map.m.setLayoutProperty("aerial", "visibility", aerial ? "visible" : "none");
  }, [map, aerial, threeD]);

  useEffect(() => {
    if (!map || !orbit) return;
    const { m } = map;
    let raf = 0, last = performance.now();
    const spin = (t: number) => {
      if (!m.isMoving()) m.setBearing(m.getBearing() + ((t - last) / 1000) * 8);
      last = t; raf = requestAnimationFrame(spin);
    };
    raf = requestAnimationFrame(spin);
    const stop = () => setOrbit(false);
    m.on("mousedown", stop); m.on("touchstart", stop);
    return () => { cancelAnimationFrame(raf); m.off("mousedown", stop); m.off("touchstart", stop); };
  }, [map, orbit]);

  const turn = (d: number) => map?.m.easeTo({ bearing: map.m.getBearing() + d, duration: 600 });
  const tilt = (d: number) => map?.m.easeTo({ pitch: Math.max(0, Math.min(80, map.m.getPitch() + d)), duration: 500 });
  const overview = () => {
    if (!map) return;
    const b = new map.lib.LngLatBounds([center.lng, center.lat], [center.lng, center.lat]);
    pins.forEach((p) => b.extend([p.lng, p.lat]));
    map.m.fitBounds(b, { padding: 60, pitch: 60, bearing: -25, duration: 1500 });
  };

  return (
    <div className={`mapwrap${threeD ? " tall" : ""}`} ref={wrap}>
      <div className="map" ref={box} role="region" aria-label={label} />
      {!drawn && <div className="map-msg">{failed ? "The map couldn't load on this device. Use the list to see details." : "Loading map…"}</div>}
      {threeD && map && (
        <div className="map-tools">
          <button onClick={() => setAerial(!aerial)} aria-pressed={aerial}>{aerial ? "Map" : "Aerial"}</button>
          <button onClick={() => setOrbit(!orbit)} aria-pressed={orbit}>{orbit ? "Stop" : "Orbit"}</button>
          <button onClick={() => turn(-45)} aria-label="Rotate left">⟲</button>
          <button onClick={() => turn(45)} aria-label="Rotate right">⟳</button>
          <button onClick={() => tilt(15)} aria-label="Tilt up">▲</button>
          <button onClick={() => tilt(-15)} aria-label="Tilt down">▼</button>
          <button onClick={overview}>All comps</button>
        </div>
      )}
    </div>
  );
}
