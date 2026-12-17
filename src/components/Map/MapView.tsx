import { useEffect, useRef, useCallback } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "leaflet.markercluster";
import "leaflet.heat";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { useStations } from "../../hooks/useStations";
import { useBoundary } from "../../hooks/useBoundary";
import { useChoropleth } from "../../hooks/useChoropleth";
import { useStore } from "../../store/useStore";
import { METRIC_COLORS } from "../../utils/metricColors";
import type { Station, MetricKey } from "../../types";
import styles from "./MapView.module.css";

const TILES: Record<string, { url: string; attr: string }> = {
  dark:      { url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=cb1_5pwt_1_b7c6c37cc58cd5fa9ea3f65f",  attr: "CartoDB" },
  light:     { url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png?key=cb1_5pwt_1_b7c6c37cc58cd5fa9ea3f65f", attr: "CartoDB" },
  street:    { url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",             attr: "OSM"     },
  satellite: { url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", attr: "Esri" },
};

const RISK_COLOR: Record<string, string> = {
  Safe:    "#4ade80",
  Warning: "#fbbf24",
  Danger:  "#f43f5e",
  Unknown: "#64748b",
};

function makeIcon(color: string, selected = false) {
  const size = selected ? 16 : 10;
  return L.divIcon({
    className: "",
    html: `<div style="
      width:${size}px;height:${size}px;border-radius:50%;
      background:${color};
      border:${selected ? "2.5px solid #fff" : "1.5px solid rgba(0,0,0,0.35)"};
      box-shadow:0 0 ${selected ? 12 : 4}px ${color}99;
      transition:all 0.2s;
    "></div>`,
    iconSize:   [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function getDistrictName(p: Record<string, any>): string {
  return p?.NAME_2 || p?.district_name || p?.name || "Unknown District";
}

function safeFlyTo(map: L.Map, lat: number, lon: number, zoom: number) {
  try {
    if (!isFinite(lat) || !isFinite(lon)) return;
    map.flyTo([lat, lon], zoom, { duration: 0.8 });
  } catch (e) {
    console.warn("flyTo skipped:", e);
  }
}

// ── Map Legend ──
function MapLegend({ metric }: { metric: MetricKey }) {
  const cfg = METRIC_COLORS[metric];
  if (!cfg) return null;
  return (
    <div className={styles.legend}>
      <div className={styles.legendTitle}>{cfg.icon} {cfg.label}</div>
      <div className={styles.legendBar} style={{ background: cfg.gradient }} />
      <div className={styles.legendLabels}>
        <span>Low</span>
        {cfg.limit && <span style={{ color: "#fbbf24" }}>Limit: {cfg.limit}{cfg.unit}</span>}
        <span>High</span>
      </div>
      <div className={styles.legendRisks}>
        {["Safe", "Warning", "Danger"].map(r => (
          <div key={r} className={styles.legendRisk}>
            <div className={styles.legendDot} style={{ background: RISK_COLOR[r] }} />
            <span>{r}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MapView() {
  const mapContainer  = useRef<HTMLDivElement>(null);
  const mapRef        = useRef<L.Map | null>(null);
  const tileRef       = useRef<L.TileLayer | null>(null);
  const clusterRef    = useRef<L.MarkerClusterGroup | null>(null);
  const boundaryRef   = useRef<L.GeoJSON | null>(null);
  const districtRef   = useRef<L.GeoJSON | null>(null);
  const choroplethRef = useRef<L.GeoJSON | null>(null);
  const heatmapRef    = useRef<L.Layer | null>(null);
  const markersRef    = useRef<Record<number, L.Marker>>({});
  const basemapRef    = useRef("dark");

  const { data: stations, loading }  = useStations();
  const { boundary, districts }      = useBoundary();
  const choroplethData               = useChoropleth();

  const {
    activeMetric, selectedStation, selectedDistrict,
    setSelectedStation, setSelectedDistrict,
    theme, showHeatmap, showChoropleth,
    toggleHeatmap, toggleChoropleth,
  } = useStore();

  // ── init map ──
// ── init map ──
useEffect(() => {
  if (!mapContainer.current || mapRef.current) return;
  mapRef.current = L.map(mapContainer.current, {
    center:   [29.05, 76.3],
    zoom:     8,
    minZoom:  1,          // ← prevent zooming out to world view
    maxZoom:  16,
    zoomControl: true,
  });
  tileRef.current = L.tileLayer(TILES.dark.url, {
    attribution: TILES.dark.attr,
  }).addTo(mapRef.current);
  return () => { mapRef.current?.remove(); mapRef.current = null; };
}, []);

  // ── theme tile swap ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const key = theme === "light" ? "light" : basemapRef.current;
    tileRef.current?.remove();
    tileRef.current = L.tileLayer(TILES[key].url, { attribution: TILES[key].attr }).addTo(map);
  }, [theme]);

  // ── state boundary ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !boundary) return;
    boundaryRef.current?.remove();
    boundaryRef.current = L.geoJSON(boundary as any, {
      style: { color: "#f97316", weight: 2.5, fillColor: "#f97316", fillOpacity: 0.03, opacity: 0.8 },
    }).addTo(map);
  }, [boundary]);

  // ── district boundaries with hover + click ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !districts) return;
    districtRef.current?.remove();
    if (showChoropleth) return;

    districtRef.current = L.geoJSON(districts as any, {
      style: {
        color:       "#7d7168",
        weight:      1,
        fillColor:   "transparent",
        fillOpacity: 0,
        opacity:     0.5,
      },
      onEachFeature(feature, layer) {
        const name = getDistrictName(feature.properties);
        layer.on({
          mouseover(e) {
            (e.target as L.Path).setStyle({
              color: "#f97316", weight: 2,
              fillColor: "#f97316", fillOpacity: 0.08,
            });
            (e.target as L.Path).bringToFront();
            layer.bindTooltip(
              `<div class="${styles.districtTooltip}">
                <span style="font-size:0.65rem;color:var(--muted);font-family:var(--font-mono)">DISTRICT</span><br/>
                <strong style="font-size:0.95rem">${name}</strong><br/>
                <span style="font-size:0.72rem;color:var(--muted)">Click to filter</span>
              </div>`,
              { sticky: true, opacity: 1, direction: "top" }
            ).openTooltip();
          },
          mouseout(e) {
            const isSelected = selectedDistrict === name;
            (e.target as L.Path).setStyle({
              color:       isSelected ? "#f97316" : "#7d7168",
              weight:      isSelected ? 2.5 : 1,
              fillColor:   isSelected ? "#f97316" : "transparent",
              fillOpacity: isSelected ? 0.1 : 0,
            });
            layer.closeTooltip();
          },
          click() {
            const isSelected = selectedDistrict === name;
            setSelectedDistrict(isSelected ? null : name);
          },
        });
      },
    }).addTo(map);
  }, [districts, showChoropleth, selectedDistrict]);

  // ── choropleth ──
  useEffect(() => {
    const map = mapRef.current;
    choroplethRef.current?.remove();
    choroplethRef.current = null;

    if (!map || !showChoropleth) {
      // rebuild plain district layer
      if (districts && map) {
        districtRef.current?.remove();
        districtRef.current = L.geoJSON(districts as any, {
          style: { color: "#7d7168", weight: 1, fillColor: "transparent", fillOpacity: 0, opacity: 0.5 },
          onEachFeature(feature, layer) {
            const name = getDistrictName(feature.properties);
            layer.on({
              mouseover(e) {
                (e.target as L.Path).setStyle({ color: "#f97316", weight: 2, fillColor: "#f97316", fillOpacity: 0.08 });
                (e.target as L.Path).bringToFront();
                layer.bindTooltip(
                  `<div class="${styles.districtTooltip}">
                    <span style="font-size:0.65rem;color:var(--muted);font-family:var(--font-mono)">DISTRICT</span><br/>
                    <strong style="font-size:0.95rem">${name}</strong>
                  </div>`,
                  { sticky: true, opacity: 1, direction: "top" }
                ).openTooltip();
              },
              mouseout(e) { districtRef.current?.resetStyle(e.target); layer.closeTooltip(); },
              click() {
                setSelectedDistrict(selectedDistrict === name ? null : name);
              },
            });
          },
        }).addTo(map);
      }
      return;
    }

    if (!choroplethData) return;
    districtRef.current?.remove();
    districtRef.current = null;

    const cfg = METRIC_COLORS[activeMetric];

    choroplethRef.current = L.geoJSON(choroplethData as any, {
      style(feature) {
        const val = feature?.properties?.avg_val ?? -1;
        const cat = feature?.properties?.category ?? "None";
        if (val < 0 || cat === "None") {
          return { color: "#3d3830", weight: 0.5, fillColor: "transparent", fillOpacity: 0, opacity: 0.3 };
        }
        const color = cfg.getColor(val);
        return { color, weight: 1.5, fillColor: color, fillOpacity: 0.4, opacity: 0.9 };
      },
      onEachFeature(feature, layer) {
        const name  = getDistrictName(feature.properties);
        const val   = feature.properties?.avg_val        ?? -1;
        const cnt   = feature.properties?.station_count  ?? 0;
        const cat   = feature.properties?.category       ?? "None";
        const color = val > 0 ? cfg.getColor(val) : "#7d7168";

        layer.on({
          mouseover(e) {
            (e.target as L.Path).setStyle({ weight: 2.5, fillOpacity: 0.6 });
            (e.target as L.Path).bringToFront();
            layer.bindTooltip(`
              <div class="${styles.districtTooltip}">
                <span style="font-size:0.65rem;color:var(--muted);font-family:var(--font-mono)">DISTRICT</span><br/>
                <strong style="font-size:0.95rem">${name}</strong><br/>
                ${val > 0
                  ? `<span style="color:${color};font-family:var(--font-mono);font-size:0.85rem;font-weight:600">
                      ${val.toFixed(2)} ${cfg.unit}
                    </span>
                    <span style="color:var(--muted);font-size:0.72rem"> · ${cnt} station${cnt !== 1 ? "s" : ""}</span><br/>
                    <span style="color:${RISK_COLOR[cat]};font-size:0.72rem">${cat}</span>`
                  : `<span style="color:var(--muted);font-size:0.72rem">No data</span>`
                }<br/>
                <span style="color:var(--muted);font-size:0.65rem">Click to filter</span>
              </div>
            `, { sticky: true, opacity: 1, direction: "top" }).openTooltip();
          },
          mouseout(e) {
            choroplethRef.current?.resetStyle(e.target);
            layer.closeTooltip();
          },
          click() {
            setSelectedDistrict(selectedDistrict === name ? null : name);
          },
        });
      },
    }).addTo(map);

    if (clusterRef.current) { clusterRef.current.remove(); map.addLayer(clusterRef.current); }
  }, [choroplethData, showChoropleth, districts, activeMetric, selectedDistrict]);

  // ── highlight selected district ──
// ── highlight selected district ──
useEffect(() => {
  const map = mapRef.current;
  if (!map) return;

  const layer = showChoropleth ? choroplethRef.current : districtRef.current;

  if (layer) {
    layer.eachLayer((l: any) => {
      const name       = getDistrictName(l.feature?.properties || {});
      const isSelected = selectedDistrict === name;
      try {
        if (showChoropleth) {
          l.setStyle({
            weight:      isSelected ? 3 : 1.5,
            fillOpacity: isSelected ? 0.65 : 0.4,
          });
        } else {
          l.setStyle({
            color:       isSelected ? "#f97316" : "#7d7168",
            weight:      isSelected ? 2.5 : 1,
            fillColor:   isSelected ? "#f97316" : "transparent",
            fillOpacity: isSelected ? 0.1 : 0,
          });
        }
      } catch (_) {}
    });
  }

  if (!selectedDistrict) {
    // zoom back to full Haryana — use setView instead of flyTo for reliability
    try { map.flyTo([29.05, 76.3], 8, { duration: 0.6 }); } catch (_) {}
    return;
  }

  // fly to selected district bounds
  try {
    if (!layer) return;
    let targetBounds: L.LatLngBounds | null = null;
    layer.eachLayer((l: any) => {
      const name = getDistrictName(l.feature?.properties || {});
      if (name === selectedDistrict && (l as any).getBounds) {
        targetBounds = (l as any).getBounds();
      }
    });
    if (targetBounds) {
      map.flyToBounds(targetBounds, { padding: [40, 40], duration: 0.8 });
    }
  } catch (e) {
    console.warn("district flyToBounds:", e);
  }
}, [selectedDistrict]);


  // ── heatmap ──
  useEffect(() => {
    const map = mapRef.current;
    try {
      if (heatmapRef.current) { map?.removeLayer(heatmapRef.current); heatmapRef.current = null; }
    } catch (_) { heatmapRef.current = null; }

    if (!map || !showHeatmap || !stations) return;

    try {
      const cfg = METRIC_COLORS[activeMetric];
      const limit = cfg.limit || 1;

      const pts = stations.features
        .filter(f => {
          const c = (f.geometry as any)?.coordinates;
          return c && isFinite(Number(c[0])) && isFinite(Number(c[1]));
        })
        .map(f => {
          const c   = (f.geometry as any).coordinates;
          const val = parseFloat((f.properties as any)?.[activeMetric] ?? 0);
          const intensity = isNaN(val) ? 0 : Math.min(val / (limit * 2), 1);
          return [Number(c[1]), Number(c[0]), intensity] as [number, number, number];
        });

      if (pts.length === 0) return;

      const heatFn = (L as any).heatLayer;
      if (typeof heatFn !== "function") return;

      heatmapRef.current = heatFn(pts, {
        minOpacity: 0.35, maxZoom: 16, max: 1.0, radius: 30, blur: 22,
        gradient: { 0.0: "#4ade80", 0.4: "#fbbf24", 0.7: "#f97316", 1.0: "#f43f5e" },
      }).addTo(map);
    } catch (e) {
      console.warn("Heatmap error:", e);
    }
  }, [showHeatmap, stations, activeMetric]);

  // ── markers ──
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !stations) return;
    clusterRef.current?.remove();

    clusterRef.current = (L as any).markerClusterGroup({
      maxClusterRadius: 45, spiderfyOnMaxZoom: true,
      showCoverageOnHover: false, zoomToBoundsOnClick: true,
      iconCreateFunction(cluster: any) {
        const count  = cluster.getChildCount();
        const ms     = cluster.getAllChildMarkers();
        // color cluster by worst risk
        const risks  = ms.map((m: any) => m.options.risk || "Safe");
        const color  = risks.includes("Danger")  ? "#f43f5e"
                     : risks.includes("Warning") ? "#fbbf24"
                     : "#4ade80";
        const size   = count > 30 ? 46 : count > 15 ? 38 : 32;
        return L.divIcon({
          html: `<div style="
            width:${size}px;height:${size}px;border-radius:50%;
            background:${color}22;border:2px solid ${color};
            display:flex;align-items:center;justify-content:center;
            font-family:'Fira Code',monospace;font-size:11px;
            font-weight:600;color:${color};
            box-shadow:0 0 12px ${color}55;
          ">${count}</div>`,
          className: "", iconSize: [size, size], iconAnchor: [size / 2, size / 2],
        });
      },
    });

    markersRef.current = {};
    const cfg = METRIC_COLORS[activeMetric];

    stations.features.forEach(feature => {
      const p      = feature.properties as any;
      const coords = (feature.geometry as any)?.coordinates;
      if (!coords) return;

      const lat = Number(coords[1]);
      const lon = Number(coords[0]);
      if (!isFinite(lat) || !isFinite(lon)) return;

      const val   = p[activeMetric];
      const color = val != null ? cfg.getColor(parseFloat(val)) : "#64748b";
      const risk  = p[`${activeMetric}_status`] || p.overall_risk || "Unknown";

      const marker = L.marker([lat, lon], {
        icon: makeIcon(color), risk,
      } as any);

      const valDisplay = val != null ? `${parseFloat(val).toFixed(2)} ${cfg.unit}` : "N/A";
      const limitText  = cfg.limit ? `Limit: ${cfg.limit} ${cfg.unit}` : "";

      marker.bindTooltip(`
        <div class="${styles.tooltip}">
          <div class="${styles.tooltipName}">${p.location}</div>
          <div class="${styles.tooltipDistrict}">${p.district}</div>
          <div class="${styles.tooltipVal}" style="color:${color}">
            ${cfg.icon} ${valDisplay}
          </div>
          ${limitText ? `<div class="${styles.tooltipLimit}">${limitText}</div>` : ""}
          <div class="${styles.tooltipRisk}" style="color:${RISK_COLOR[risk] || "#64748b"}">${risk}</div>
        </div>
      `, { sticky: true, opacity: 1 });

      marker.on("click", () => {
        setSelectedStation({ ...p, lat, lon } as Station);
        safeFlyTo(map, lat, lon, 13);
        Object.entries(markersRef.current).forEach(([mid, m]) => {
          const f   = stations.features.find(x => x.properties?.id === parseInt(mid));
          const v   = (f?.properties as any)?.[activeMetric];
          const c   = v != null ? cfg.getColor(parseFloat(v)) : "#64748b";
          m.setIcon(makeIcon(c, parseInt(mid) === p.id));
        });
      });

      clusterRef.current!.addLayer(marker);
      markersRef.current[p.id] = marker;
    });

   if (clusterRef.current) map.addLayer(clusterRef.current);
  }, [stations, activeMetric]);

  // ── fly to / deselect station ──
const hasMounted = useRef(false);

// ── fly to / deselect ──
useEffect(() => {
  const map = mapRef.current;
  if (!map) return;

  // skip the very first render — map already initialized at correct position
  if (!hasMounted.current) {
    hasMounted.current = true;
    return;
  }

  try {
    if (!selectedStation) {
      map.flyTo([29.05, 76.3], 8, { duration: 0.8 });
      Object.entries(markersRef.current).forEach(([mid, m]) => {
        const f   = stations?.features.find(x => x.properties?.id === parseInt(mid));
        const v   = (f?.properties as any)?.[activeMetric];
        const cfg = METRIC_COLORS[activeMetric];
        const c   = v != null ? cfg.getColor(parseFloat(v)) : "#64748b";
        m.setIcon(makeIcon(c, false));
      });
      return;
    }
    const lat = Number(selectedStation.lat);
    const lon = Number(selectedStation.lon);
    if (!isFinite(lat) || !isFinite(lon)) return;
    map.flyTo([lat, lon], 13, { duration: 0.8 });
  } catch (e) {
    console.warn("fly:", e);
  }
}, [selectedStation]);

  // ── export ──
  const exportPNG = useCallback(async () => {
    if (!mapContainer.current) return;
    const canvas = await html2canvas(mapContainer.current, { useCORS: true, scale: 2 });
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `haryana_${activeMetric}_map.png`;
    a.click();
  }, [activeMetric]);

  const exportPDF = useCallback(async () => {
    if (!mapContainer.current) return;
    const canvas  = await html2canvas(mapContainer.current, { useCORS: true, scale: 2 });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF({ orientation: "landscape", unit: "px", format: [canvas.width / 2, canvas.height / 2] });
    pdf.addImage(imgData, "PNG", 0, 0, canvas.width / 2, canvas.height / 2);
    pdf.save(`haryana_${activeMetric}_map.pdf`);
  }, [activeMetric]);

  return (
    <div className={styles.wrap}>
      <div ref={mapContainer} className={styles.map} />

      {/* overlay */}
      <div className={styles.overlay}>
        <span>{stations?.features.length ?? "—"} stations</span>
        {selectedDistrict && (
          <span className={styles.districtPill}>
            {selectedDistrict}
            <button onClick={() => setSelectedDistrict(null)}>✕</button>
          </span>
        )}
        {loading && <span className={styles.loading}>updating…</span>}
      </div>

      {/* legend */}
      <MapLegend metric={activeMetric} />

      {/* layer controls */}
      <div className={styles.layerControls}>
        <button className={`${styles.layerBtn} ${showHeatmap    ? styles.layerActive : ""}`} onClick={toggleHeatmap}>🌡 Heat</button>
        <button className={`${styles.layerBtn} ${showChoropleth ? styles.layerActive : ""}`} onClick={toggleChoropleth}>🗺 District Avg</button>
      </div>

      {/* basemap */}
      <div className={styles.basemapRow}>
        {(["dark","light","street","satellite"] as const).map(b => (
          <button key={b}
            className={`${styles.mapBtn} ${basemapRef.current === b ? styles.mapBtnActive : ""}`}
            onClick={() => {
              const map = mapRef.current; if (!map) return;
              basemapRef.current = b;
              tileRef.current?.remove();
              tileRef.current = L.tileLayer(TILES[b].url, { attribution: TILES[b].attr }).addTo(map);
            }}
          >{b}</button>
        ))}
      </div>

      {/* export */}
      <div className={styles.exportRow}>
        <button className={styles.exportBtn} onClick={exportPNG}>↓ PNG</button>
        <button className={styles.exportBtn} onClick={exportPDF}>↓ PDF</button>
      </div>
    </div>
  );
}