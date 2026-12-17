import { useState, useEffect } from "react";
import { api } from "../api";
import { useStore } from "../store/useStore";
import type { GeoJSONCollection } from "../types";

export function useStations() {
  const { activeMetric, selectedDistrict, selectedRisk } = useStore();
  const [data,    setData]    = useState<GeoJSONCollection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api.getStations(
      activeMetric,
      selectedDistrict || undefined,
      selectedRisk     || undefined,
    )
      .then(d  => { setData(d); setError(null); })
      .catch(() => setError("Failed to load stations"))
      .finally(() => setLoading(false));
  }, [activeMetric, selectedDistrict, selectedRisk]);

  return { data, loading, error };
}