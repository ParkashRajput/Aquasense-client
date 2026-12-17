import { create } from "zustand";
import type { Station, OverviewStats, MetricKey, RiskLevel } from "../types";

interface AppState {
  // active metric layer
  activeMetric:     MetricKey;
  // filters
  selectedDistrict: string | null;
  selectedRisk:     RiskLevel | null;
  // data
  overviewStats:    OverviewStats | null;
  selectedStation:  Station | null;
  // ui
  theme:            "dark" | "light";
  showHeatmap:      boolean;
  showChoropleth:   boolean;

  // actions
  setActiveMetric:     (m: MetricKey)           => void;
  setSelectedDistrict: (d: string | null)       => void;
  setSelectedRisk:     (r: RiskLevel | null)    => void;
  setOverviewStats:    (s: OverviewStats)       => void;
  setSelectedStation:  (s: Station | null)      => void;
  toggleTheme:         ()                       => void;
  toggleHeatmap:       ()                       => void;
  toggleChoropleth:    ()                       => void;
}

export const useStore = create<AppState>((set, get) => ({
  activeMetric:     "ph",
  selectedDistrict: null,
  selectedRisk:     null,
  overviewStats:    null,
  selectedStation:  null,
  theme:            "dark",
  showHeatmap:      false,
  showChoropleth:   false,

  setActiveMetric:     (activeMetric)     => set({ activeMetric }),
  setSelectedDistrict: (selectedDistrict) => set({ selectedDistrict }),
  setSelectedRisk:     (selectedRisk)     => set({ selectedRisk }),
  setOverviewStats:    (overviewStats)    => set({ overviewStats }),
  setSelectedStation:  (selectedStation)  => set({ selectedStation }),
  toggleTheme:         ()                 => set({ theme: get().theme === "dark" ? "light" : "dark" }),
  toggleHeatmap:       ()                 => set({ showHeatmap: !get().showHeatmap }),
  toggleChoropleth:    ()                 => set({ showChoropleth: !get().showChoropleth }),
}));