import { useState, useEffect } from "react";
import { api } from "../api";
import { useStore } from "../store/useStore";
import type { MetricStats, MetricStandard, MetricKey } from "../types";

export function useMetricStats() {
  const { activeMetric, selectedDistrict } = useStore();
  const [stats,   setStats]   = useState<MetricStats | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.getMetricStats(activeMetric, selectedDistrict || undefined)
      .then(setStats)
      .finally(() => setLoading(false));
  }, [activeMetric, selectedDistrict]);

  return { stats, loading };
}

export function useAllMetricStats() {
  const { selectedDistrict } = useStore();
  const [stats,   setStats]   = useState<Record<MetricKey, MetricStats> | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.getAllMetricStats(selectedDistrict || undefined)
      .then(setStats)
      .finally(() => setLoading(false));
  }, [selectedDistrict]);

  return { stats, loading };
}

export function useMetricsConfig() {
  const [config, setConfig] = useState<Record<MetricKey, MetricStandard> | null>(null);
  useEffect(() => { api.getMetricsConfig().then(setConfig); }, []);
  return config;
}