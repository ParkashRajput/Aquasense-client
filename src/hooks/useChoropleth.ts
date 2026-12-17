import { useState, useEffect } from "react";
import { api } from "../api";
import { useStore } from "../store/useStore";
import type { GeoJSONCollection } from "../types";

export function useChoropleth() {
  const { activeMetric, showChoropleth } = useStore();
  const [data, setData] = useState<GeoJSONCollection | null>(null);

  useEffect(() => {
    if (!showChoropleth) return;
    api.getDistrictChoropleth(activeMetric).then(setData);
  }, [activeMetric, showChoropleth]);

  return data;
}