import { useEffect, useState } from "react";
import { useStore } from "./store/useStore";
import { api } from "./api";
import Navbar from "./components/Navbar/Navbar";
import Sidebar from "./components/Sidebar/Sidebar";
import MapView from "./components/Map/MapView";
import StationPanel from "./components/StationPanel/StationPanel";
import AnalyticsBar from "./components/Analytics/AnalyticsBar";
import MetricSelector from "./components/MetricSelector/MetricSelector";
import styles from "./App.module.css";

type Sheet = "filters" | "analytics" | "station" | null;

export default function App() {
  const {
    selectedDistrict,
    setOverviewStats,
    theme,
    selectedStation,
  } = useStore();

  const [activeSheet, setActiveSheet] = useState<Sheet>(null);

  // fetch overview stats whenever district filter changes
  useEffect(() => {
    api.getOverviewStats(selectedDistrict || undefined).then(setOverviewStats);
  }, [selectedDistrict]);

  // apply theme to root element
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // auto open station sheet on mobile when station selected
  useEffect(() => {
    if (selectedStation && window.innerWidth <= 768) {
      setActiveSheet("station");
    }
    if (!selectedStation && activeSheet === "station") {
      setActiveSheet(null);
    }
  }, [selectedStation]);

  const toggleSheet = (sheet: Sheet) => {
    setActiveSheet(prev => prev === sheet ? null : sheet);
  };

  const closeSheet = () => setActiveSheet(null);

  return (
    <div className={styles.root}>
      <Navbar />

      {/* ── DESKTOP ── */}
      <div className={styles.desktopBody}>
        <Sidebar onClose={closeSheet} />
        <div className={styles.desktopCenter}>
          <MetricSelector />
          <MapView />
          <div className={styles.desktopAnalytics}>
            <AnalyticsBar />
          </div>
        </div>
        <StationPanel />
      </div>

      {/* ── MOBILE ── */}
      <div className={styles.mobileBody}>

        <div className={styles.mobileMap}>
          <MapView />
        </div>

        {activeSheet && (
          <div className={styles.sheetOverlay} onClick={closeSheet} />
        )}

        {/* filters sheet */}
        <div className={`${styles.sheet} ${activeSheet === "filters" ? styles.sheetOpen : ""}`}>
          <div className={styles.sheetHandle} onClick={() => toggleSheet("filters")} />
          <div className={styles.sheetContent}>
            <Sidebar onClose={closeSheet} />
          </div>
        </div>

        {/* analytics sheet */}
        <div className={`${styles.sheet} ${styles.sheetAnalytics} ${activeSheet === "analytics" ? styles.sheetOpen : ""}`}>
          <div className={styles.sheetHandle} onClick={() => toggleSheet("analytics")} />
          <div className={styles.sheetContent}>
            <MetricSelector />
            <AnalyticsBar />
          </div>
        </div>

        {/* station sheet */}
        <div className={`${styles.sheet} ${styles.sheetStation} ${activeSheet === "station" ? styles.sheetOpen : ""}`}>
          <div className={styles.sheetHandle} onClick={() => toggleSheet("station")} />
          <div className={styles.sheetContent}>
            <StationPanel mobileClose={closeSheet} />
          </div>
        </div>

        {/* bottom nav */}
        <div className={styles.bottomNav}>
          <button
            className={`${styles.navBtn} ${activeSheet === "filters" ? styles.navBtnActive : ""}`}
            onClick={() => toggleSheet("filters")}
          >
            <span className={styles.navIcon}>⚙</span>
            <span className={styles.navLabel}>Filters</span>
          </button>
          <button
            className={`${styles.navBtn} ${activeSheet === "analytics" ? styles.navBtnActive : ""}`}
            onClick={() => toggleSheet("analytics")}
          >
            <span className={styles.navIcon}>📊</span>
            <span className={styles.navLabel}>Analytics</span>
          </button>
          <button
            className={`${styles.navBtn} ${activeSheet === "station" ? styles.navBtnActive : ""}`}
            onClick={() => toggleSheet("station")}
          >
            <span className={styles.navIcon}>📍</span>
            <span className={styles.navLabel}>Station</span>
          </button>
        </div>
      </div>
    </div>
  );
}