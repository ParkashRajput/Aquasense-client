import { useStore } from "../../store/useStore";
import { METRIC_COLORS } from "../../utils/metricColors";
import styles from "./Navbar.module.css";

export default function Navbar() {
  const { overviewStats, theme, toggleTheme, activeMetric, selectedDistrict } = useStore();

  const safePct   = overviewStats?.safe_pct   ?? 0;
  const compColor = safePct >= 80 ? "var(--safe)"
    : safePct >= 60 ? "#fbbf24"
    : "var(--acidic)";

  const cfg = METRIC_COLORS[activeMetric];

  const getAvgVal = () => {
    if (!overviewStats) return 0;
    const map: Record<string, number> = {
      ph:       overviewStats.avg_ph,
      fluoride: overviewStats.avg_fluoride,
      arsenic:  overviewStats.avg_arsenic,
      uranium:  overviewStats.avg_uranium,
      no3:      overviewStats.avg_no3,
    };
    return map[activeMetric] ?? 0;
  };

  const avgVal = getAvgVal();

  return (
    <nav className={styles.nav}>
      <div className={styles.brand}>
        <span className={styles.logo}>Aqua<span className={styles.accent}>Sense</span></span>
        <span className={styles.badge}>HARYANA</span>
        <span className={`${styles.badge} ${styles.desktopOnly}`}>22 DISTRICTS</span>
        <span className={`${styles.badge} ${styles.desktopOnly}`}>879 STATIONS</span>
        {selectedDistrict && (
          <span className={styles.districtBadge}>📍 {selectedDistrict}</span>
        )}
      </div>

      <div className={styles.right}>
        <div className={`${styles.metricIndicator} ${styles.desktopOnly}`}>
          <span>{cfg?.icon}</span>
          <span className={styles.metricName}>{cfg?.label}</span>
          {avgVal > 0 && (
            <span className={styles.metricAvg} style={{ color: cfg?.getColor(avgVal) }}>
              avg {avgVal.toFixed(2)}{cfg?.unit}
            </span>
          )}
        </div>

        <span className={`${styles.stat} ${styles.desktopOnly}`}>
          Stations <strong>{overviewStats?.total ?? "—"}</strong>
        </span>

        <div className={styles.compPill} style={{ borderColor: compColor }}>
          <span className={styles.compDot} style={{ background: compColor }} />
          <span style={{ color: compColor, fontFamily: "var(--font-mono)", fontSize: "0.68rem", fontWeight: 600 }}>
            {safePct.toFixed(0)}%
          </span>
          <span className={styles.desktopOnly}
            style={{ fontFamily: "var(--font-mono)", fontSize: "0.62rem", color: "var(--muted)" }}>
            &nbsp;safe
          </span>
        </div>

        <button className={styles.themeBtn} onClick={toggleTheme}>
          {theme === "dark" ? "☀" : "☾"}
          <span className={styles.desktopOnly}>&nbsp;{theme === "dark" ? "Light" : "Dark"}</span>
        </button>

        <div className={styles.liveDot} />
      </div>
    </nav>
  );
}