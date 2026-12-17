import { useStore } from "../../store/useStore";
import { useStations } from "../../hooks/useStations";
import { useAnimatedCounter } from "../../hooks/useAnimatedCounter";
import { useMetricStats } from "../../hooks/useMetrics";
import { METRIC_COLORS } from "../../utils/metricColors";
import { api } from "../../api";
import type { MetricKey } from "../../types";
import styles from "./Sidebar.module.css";

interface SidebarProps {
  onClose?: () => void;
}

const RISK_COLOR: Record<string, string> = {
  Safe:    "var(--safe)",
  Warning: "#fbbf24",
  Danger:  "var(--acidic)",
};

export default function Sidebar({ onClose }: SidebarProps) {
  const {
    overviewStats,
    activeMetric,
    selectedDistrict,
    setSelectedDistrict,
    selectedStation,
    setSelectedStation,
  } = useStore();

  const { data: stations, loading } = useStations();
  const { stats: metricStats }      = useMetricStats();
  const features                    = stations?.features ?? [];
  const cfg                         = METRIC_COLORS[activeMetric];

  // animated counters
  const animTotal   = useAnimatedCounter(overviewStats?.total         ?? 0);
  const animSafe    = useAnimatedCounter(overviewStats?.safe_count    ?? 0);
  const animWarning = useAnimatedCounter(overviewStats?.warning_count ?? 0);
  const animDanger  = useAnimatedCounter(overviewStats?.danger_count  ?? 0);

  const safePct    = overviewStats?.safe_pct    ?? 0;
  const compColor  = safePct >= 80 ? "var(--safe)" : safePct >= 60 ? "#fbbf24" : "var(--acidic)";
  const compLabel  = safePct >= 80 ? "✅ Good Standing" : safePct >= 60 ? "⚠ Needs Attention" : "🔴 Critical";

  // unique districts from loaded stations
  const districts = [...new Set(
    features.map(f => (f.properties as any)?.district).filter(Boolean)
  )].sort();

  const handleExport = () => {
    window.open(api.getExportUrl(selectedDistrict || undefined), "_blank");
  };

  return (
    <aside className={styles.aside}>

      {/* header */}
      <div className={styles.sectionRow}>
        <div>
          <div className={styles.label}>Overall Compliance</div>
          <div className={styles.compPct} style={{ color: compColor }}>
            {safePct.toFixed(1)}%
          </div>
          <div className={styles.barWrap}>
            <div className={styles.bar} style={{ width: `${safePct}%`, background: compColor }} />
          </div>
          <div className={styles.compLabel}>{compLabel}</div>
        </div>
        <button className={styles.closeBtn} onClick={onClose}>✕</button>
      </div>

      {/* overview metrics */}
      <div className={styles.section}>
        <div className={styles.label}>Overview</div>
        <div className={styles.metricsGrid}>
          <div className={styles.metric}>
            <div className={styles.metricVal}>{animTotal}</div>
            <div className={styles.metricKey}>Stations</div>
          </div>
          <div className={styles.metric}>
            <div className={styles.metricVal}>{overviewStats?.districts ?? "—"}</div>
            <div className={styles.metricKey}>Districts</div>
          </div>
          <div className={`${styles.metric} ${styles.safe}`}>
            <div className={styles.metricVal}>{animSafe}</div>
            <div className={styles.metricKey}>Safe</div>
          </div>
          <div className={`${styles.metric} ${styles.warning}`}>
            <div className={styles.metricVal}>{animWarning}</div>
            <div className={styles.metricKey}>Warning</div>
          </div>
          <div className={`${styles.metric} ${styles.danger}`}>
            <div className={styles.metricVal}>{animDanger}</div>
            <div className={styles.metricKey}>Danger</div>
          </div>
          <div className={styles.metric}>
            <div className={styles.metricVal}>{overviewStats?.avg_ph?.toFixed(1) ?? "—"}</div>
            <div className={styles.metricKey}>Avg pH</div>
          </div>
        </div>
      </div>

      {/* active metric stats */}
      {metricStats && (
        <div className={styles.section}>
          <div className={styles.label}>
            {cfg?.icon} Active — {cfg?.label}
            {cfg?.unit && <span className={styles.unitBadge}>{cfg.unit}</span>}
          </div>
          <div className={styles.metricStat}>
            <span className={styles.metricStatKey}>Average</span>
            <span className={styles.metricStatVal}>{metricStats.avg.toFixed(2)} {cfg?.unit}</span>
          </div>
          <div className={styles.metricStat}>
            <span className={styles.metricStatKey}>Maximum</span>
            <span className={styles.metricStatVal} style={{ color: "var(--acidic)" }}>
              {metricStats.max_val.toFixed(2)} {cfg?.unit}
            </span>
          </div>
          {cfg?.limit && (
            <div className={styles.metricStat}>
              <span className={styles.metricStatKey}>{metricStats.standard} Limit</span>
              <span className={styles.metricStatVal} style={{ color: "#fbbf24" }}>
                {cfg.limit} {cfg.unit}
              </span>
            </div>
          )}
          <div className={styles.metricStat}>
            <span className={styles.metricStatKey}>Exceeding limit</span>
            <span className={styles.metricStatVal} style={{ color: metricStats.danger_count > 0 ? "var(--acidic)" : "var(--safe)" }}>
              {metricStats.danger_count + metricStats.warning_count} stations
            </span>
          </div>

          {/* risk breakdown bar */}
          <div className={styles.riskBarWrap}>
            <div
              className={styles.riskSegment}
              style={{ width: `${metricStats.safe_pct}%`, background: "var(--safe)" }}
              title={`Safe: ${metricStats.safe_count}`}
            />
            <div
              className={styles.riskSegment}
              style={{ width: `${(metricStats.warning_count / metricStats.total) * 100}%`, background: "#fbbf24" }}
              title={`Warning: ${metricStats.warning_count}`}
            />
            <div
              className={styles.riskSegment}
              style={{ width: `${(metricStats.danger_count / metricStats.total) * 100}%`, background: "var(--acidic)" }}
              title={`Danger: ${metricStats.danger_count}`}
            />
          </div>
          <div className={styles.riskLabels}>
            <span style={{ color: "var(--safe)" }}>Safe {metricStats.safe_count}</span>
            <span style={{ color: "#fbbf24" }}>Warn {metricStats.warning_count}</span>
            <span style={{ color: "var(--acidic)" }}>Danger {metricStats.danger_count}</span>
          </div>
        </div>
      )}

      {/* health alerts */}
      {overviewStats && (
        <div className={styles.section}>
          <div className={styles.label}>🚨 State Health Alerts</div>
          {[
            { key: "max_arsenic",  label: "Arsenic",  limit: 10,   unit: "ppb",  val: overviewStats.max_arsenic  },
            { key: "max_uranium",  label: "Uranium",  limit: 30,   unit: "ppb",  val: overviewStats.max_uranium  },
            { key: "max_fluoride", label: "Fluoride", limit: 1.5,  unit: "mg/L", val: overviewStats.max_fluoride },
            { key: "max_no3",      label: "Nitrate",  limit: 45,   unit: "mg/L", val: overviewStats.max_no3      },
          ].map(({ key, label, limit, unit, val }) => {
            if (val == null) return null;
            const exceeded = val > limit;
            return (
              <div key={key} className={styles.alertRow}>
                <span className={styles.alertLabel}>{label}</span>
                <span
                  className={styles.alertVal}
                  style={{ color: exceeded ? "var(--acidic)" : "var(--safe)" }}
                >
                  {val.toFixed(2)} {unit}
                  {exceeded && <span className={styles.alertBadge}>EXCEEDS {limit}</span>}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* district filter */}
      <div className={styles.section}>
        <div className={styles.label}>Filter by District</div>
        <select
          className={styles.select}
          value={selectedDistrict ?? ""}
          onChange={e => {
            setSelectedDistrict(e.target.value || null);
            onClose?.();
          }}
        >
          <option value="">— All Districts —</option>
          {districts.map(d => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        {selectedDistrict && (
          <button
            className={styles.clearBtn}
            onClick={() => {setSelectedDistrict(null),
              selectedStation(null);            
            }}
          >
            ✕ Clear filter
          </button>
        )}
      </div>

      {/* station search */}
      <div className={styles.section}>
        <div className={styles.label}>Find Station</div>
        <select
          className={styles.select}
          value={selectedStation?.id ?? ""}
          onChange={e => {
            const id = parseInt(e.target.value);
            if (!id) { setSelectedStation(null); return; }
            const feature = features.find(f => f.properties?.id === id);
            if (!feature) return;
            const p      = feature.properties as any;
            const coords = (feature.geometry as any)?.coordinates;
            if (!coords) return;
            const lon = parseFloat(coords[0]);
            const lat = parseFloat(coords[1]);
            if (isNaN(lat) || isNaN(lon)) return;
            setSelectedStation({ ...p, lat, lon });
            onClose?.();
          }}
        >
          <option value="">— All Stations —</option>
          {[...features]
            .sort((a, b) =>
              (a.properties?.location ?? "").localeCompare(b.properties?.location ?? "")
            )
            .map(f => {
              const p   = f.properties as any;
              const val = p[activeMetric];
              return (
                <option key={p.id} value={p.id}>
                  {p.location} ({p.district}){val != null ? ` · ${parseFloat(val).toFixed(1)}${cfg?.unit}` : ""}
                </option>
              );
            })}
        </select>
      </div>

      {/* export */}
      <div className={`${styles.section} ${styles.grow}`}>
        <div className={styles.label}>Export Data</div>
        <button className={styles.exportBtn} onClick={handleExport}>
          ↓ Download CSV {selectedDistrict ? `(${selectedDistrict})` : "(All Haryana)"}
        </button>
      </div>

      <div className={styles.footer}>
        <span>🗺 Haryana · 22 Districts</span>
        <span>🔬 BIS 10500 · WHO Standards</span>
        <span>📅 2023</span>
      </div>

    </aside>
  );
}