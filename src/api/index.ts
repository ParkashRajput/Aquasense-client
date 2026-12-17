import axios from "axios";
import type {
  GeoJSONCollection, OverviewStats,
  MetricStats, MetricStandard, DistrictStats, MetricKey,
} from "../types";

const BASE = import.meta.env.VITE_API_URL || "https://aquasense-server-haryana.onrender.com/api";

export const api = {

  // ── Stations ──
  getStations: (metric: MetricKey, district?: string, risk?: string) =>
    axios.get<GeoJSONCollection>(`${BASE}/stations`, {
      params: { metric, district, risk },
    }).then(r => r.data),

  getAllStations: (district?: string) =>
    axios.get<GeoJSONCollection>(`${BASE}/stations/all`, {
      params: { district },
    }).then(r => r.data),

  // ── Boundaries ──
getBoundary: () =>
  cached("boundary", () =>
    axios.get<GeoJSONCollection>(`${BASE}/boundary`).then(r => r.data)
  ),

getDistricts: () =>
  cached("districts", () =>
    axios.get<GeoJSONCollection>(`${BASE}/districts`).then(r => r.data)
  ),

  getDistrictChoropleth: (metric: MetricKey) =>
    axios.get<GeoJSONCollection>(`${BASE}/districts/choropleth`, {
      params: { metric },
    }).then(r => r.data),

  // ── Stats ──
  getOverviewStats: (district?: string) =>
    axios.get<OverviewStats>(`${BASE}/stats`, {
      params: { district },
    }).then(r => r.data),

  getMetricStats: (metric: MetricKey, district?: string) =>
    axios.get<MetricStats>(`${BASE}/stats/metric`, {
      params: { metric, district },
    }).then(r => r.data),

  getAllMetricStats: (district?: string) =>
    axios.get<Record<MetricKey, MetricStats>>(`${BASE}/stats/all-metrics`, {
      params: { district },
    }).then(r => r.data),

  getDistrictStats: (metric: MetricKey) =>
    axios.get<DistrictStats[]>(`${BASE}/districts/stats`, {
      params: { metric },
    }).then(r => r.data),

  // ── Metrics config ──
getMetricsConfig: () =>
  cached("metrics", () =>
    axios.get<Record<MetricKey, MetricStandard>>(`${BASE}/metrics`).then(r => r.data)
  ),

  // ── Export ──
  getExportUrl: (district?: string) =>
    `${BASE}/export/csv${district ? `?district=${district}` : ""}`,
};
// simple in-memory cache for static data
const cache: Record<string, any> = {};

const cached = async <T>(key: string, fn: () => Promise<T>): Promise<T> => {
  if (cache[key]) return cache[key];
  const result = await fn();
  cache[key] = result;
  return result;
};