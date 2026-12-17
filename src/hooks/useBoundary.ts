import { useState, useEffect } from "react";
import { api } from "../api";
import type { GeoJSONCollection } from "../types";

export function useBoundary() {
  const [boundary,  setBoundary]  = useState<GeoJSONCollection | null>(null);
  const [districts, setDistricts] = useState<GeoJSONCollection | null>(null);

  useEffect(() => {
    api.getBoundary().then(setBoundary);
    api.getDistricts().then(setDistricts);
  }, []);

  return { boundary, districts };
}