import { useEffect, useRef } from "react";
import { useStore } from "../../store/useStore";
import { useStations } from "../../hooks/useStations";
import { METRIC_COLORS, METRIC_GROUPS, ALL_METRIC_KEYS } from "../../utils/metricColors";
import type { MetricKey } from "../../types";
import styles from "./StationPanel.module.css";

const RISK_COLOR: Record<string, string> = {
  Safe:    "#4ade80",
  Warning: "#fbbf24",
  Danger:  "#f43f5e",
  Unknown: "#64748b",
};

// ── pH Gauge ──
function PhGauge({ ph }: { ph: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const W   = canvas.offsetWidth || 260;
    canvas.width  = W;
    canvas.height = 140;
    const cx = W / 2, cy = 118, r = Math.min(W * 0.38, 96);

    ctx.clearRect(0, 0, W, 140);

    const segs = [
      { from: Math.PI,                          to: Math.PI + Math.PI * (6.5 / 14),  color: "rgba(244,63,94,0.7)"  },
      { from: Math.PI + Math.PI * (6.5 / 14),  to: Math.PI + Math.PI * (8.5 / 14),  color: "rgba(74,222,128,0.7)" },
      { from: Math.PI + Math.PI * (8.5 / 14),  to: 2 * Math.PI,                      color: "rgba(96,165,250,0.7)" },
    ];
    segs.forEach(seg => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, seg.from, seg.to);
      ctx.lineWidth = 16; ctx.strokeStyle = seg.color; ctx.lineCap = "butt";
      ctx.stroke();
    });

    const angle = Math.PI + Math.PI * (ph / 14);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + (r - 22) * Math.cos(angle), cy + (r - 22) * Math.sin(angle));
    ctx.lineWidth = 2.5; ctx.strokeStyle = "#f0ebe4"; ctx.lineCap = "round"; ctx.stroke();

    ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 2 * Math.PI);
    ctx.fillStyle = "#f0ebe4"; ctx.fill();

    ctx.font = `700 ${Math.round(r * 0.3)}px 'Fraunces', serif`;
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    ctx.fillText(ph.toFixed(2), cx, cy - 10);
    ctx.font = `500 11px 'Fira Code', monospace`;
    ctx.fillStyle = "#7d7168"; ctx.fillText("pH", cx, cy + 2);
  }, [ph]);

  return <canvas ref={canvasRef} className={styles.gauge} height={140} />;
}

// ── Metric Row ──
function MetricRow({
  metricKey, value, unit, label, limit, icon,
}: {
  metricKey: MetricKey;
  value:     number | null;
  unit:      string;
  label:     string;
  limit:     number | null;
  icon:      string;
}) {
  if (value == null || isNaN(value)) return null;

  const cfg      = METRIC_COLORS[metricKey];
  const risk     = cfg?.getRisk(value) ?? "Unknown";
  const color    = cfg?.getColor(value) ?? "#64748b";
  const exceeded = limit != null && value > limit;
  const pct      = limit ? Math.min((value / (limit * 2)) * 100, 100) : 0;

  return (
    <div className={styles.metricRow}>
      <div className={styles.metricRowLeft}>
        <span className={styles.metricIcon}>{icon}</span>
        <span className={styles.metricLabel}>{label}</span>
      </div>
      <div className={styles.metricRowRight}>
        <span className={styles.metricValue} style={{ color }}>
          {value.toFixed(value < 10 ? 2 : 1)} {unit}
        </span>
        {exceeded && (
          <span className={styles.exceedsBadge}>↑ LIMIT</span>
        )}
        <span
          className={styles.riskDot}
          style={{ background: RISK_COLOR[risk] }}
          title={risk}
        />
      </div>
      {limit && (
        <div className={styles.metricBar}>
          <div
            className={styles.metricBarFill}
            style={{ width: `${pct}%`, background: color }}
          />
          <div
            className={styles.metricBarLimit}
            style={{ left: `${Math.min((limit / (limit * 2)) * 100, 100)}%` }}
          />
        </div>
      )}
    </div>
  );
}

// ── District Overview (shown when nothing selected) ──
function DistrictOverview() {
  const { overviewStats, selectedDistrict } = useStore();
  const { data: stations }                  = useStations();
  const features                            = stations?.features ?? [];

  const safePct   = overviewStats?.safe_pct   ?? 0;
  const compColor = safePct >= 80 ? "#4ade80" : safePct >= 60 ? "#fbbf24" : "#f43f5e";

  // worst stations by overall risk across key health metrics
  const worstStations = features
    .filter(f => (f.properties as any)?.overall_risk === "Danger")
    .map(f => {
      const p = f.properties as any;
      return {
        id:       p.id,
        location: p.location,
        district: p.district,
        arsenic:  p.arsenic,
        uranium:  p.uranium,
        fluoride: p.fluoride,
        no3:      p.no3,
      };
    })
    .slice(0, 6);

  return (
    <div className={styles.overview}>

      <div className={styles.overviewHeader}>
        <div className={styles.label}>State Overview</div>
        <div className={styles.overviewTitle}>
          {selectedDistrict ? selectedDistrict : "Haryana"}
        </div>
        <div className={styles.overviewSub}>
          {selectedDistrict ? "District View" : "All 22 Districts · 2023"}
        </div>
      </div>

      {/* compliance ring */}
      <div className={styles.compSection}>
        <div className={styles.label}>Overall Compliance</div>
        <div className={styles.compRingWrap}>
          <svg viewBox="0 0 80 80" className={styles.compRing}>
            <circle cx="40" cy="40" r="32" fill="none" stroke="var(--border2)" strokeWidth="7" />
            <circle
              cx="40" cy="40" r="32" fill="none"
              stroke={compColor} strokeWidth="7"
              strokeDasharray={`${2 * Math.PI * 32}`}
              strokeDashoffset={`${2 * Math.PI * 32 * (1 - safePct / 100)}`}
              strokeLinecap="round"
              transform="rotate(-90 40 40)"
              style={{ transition: "stroke-dashoffset 1s ease" }}
            />
            <text x="40" y="37" textAnchor="middle" fill={compColor}
              style={{ fontSize: "13px", fontWeight: 700, fontFamily: "Fraunces, serif" }}>
              {safePct.toFixed(0)}%
            </text>
            <text x="40" y="50" textAnchor="middle" fill="var(--muted)"
              style={{ fontSize: "7px", fontFamily: "Fira Code, monospace" }}>
              SAFE
            </text>
          </svg>
          <div className={styles.compStats}>
            <div className={styles.compRow}>
              <span className={styles.compDot} style={{ background: "#4ade80" }} />
              <span className={styles.compKey}>Safe</span>
              <span className={styles.compVal}>{overviewStats?.safe_count ?? "—"}</span>
            </div>
            <div className={styles.compRow}>
              <span className={styles.compDot} style={{ background: "#fbbf24" }} />
              <span className={styles.compKey}>Warning</span>
              <span className={styles.compVal}>{overviewStats?.warning_count ?? "—"}</span>
            </div>
            <div className={styles.compRow}>
              <span className={styles.compDot} style={{ background: "#f43f5e" }} />
              <span className={styles.compKey}>Danger</span>
              <span className={styles.compVal}>{overviewStats?.danger_count ?? "—"}</span>
            </div>
            <div className={styles.compRow}>
              <span className={styles.compDot} style={{ background: "var(--muted)" }} />
              <span className={styles.compKey}>Stations</span>
              <span className={styles.compVal}>{overviewStats?.total ?? "—"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* critical health metrics */}
      <div className={styles.alertsSection}>
        <div className={styles.label}>🚨 Critical Readings (State Max)</div>
        {[
          { key: "arsenic",  label: "Arsenic",  val: overviewStats?.max_arsenic,  limit: 10,  unit: "ppb"  },
          { key: "uranium",  label: "Uranium",  val: overviewStats?.max_uranium,  limit: 30,  unit: "ppb"  },
          { key: "fluoride", label: "Fluoride", val: overviewStats?.max_fluoride, limit: 1.5, unit: "mg/L" },
          { key: "no3",      label: "Nitrate",  val: overviewStats?.max_no3,      limit: 45,  unit: "mg/L" },
        ].map(({ key, label, val, limit, unit }) => {
          if (val == null) return null;
          const exceeded  = val > limit;
          const cfg       = METRIC_COLORS[key as MetricKey];
          const color     = cfg?.getColor(val) ?? "#64748b";
          return (
            <div key={key} className={styles.criticalRow}>
              <div className={styles.criticalLeft}>
                <span className={styles.criticalIcon}>{cfg?.icon}</span>
                <span className={styles.criticalLabel}>{label}</span>
              </div>
              <div className={styles.criticalRight}>
                <span style={{ color, fontFamily: "var(--font-mono)", fontSize: "0.8rem", fontWeight: 600 }}>
                  {val.toFixed(2)} {unit}
                </span>
                {exceeded && (
                  <span className={styles.exceedsBadge}>
                    {((val / limit) * 100).toFixed(0)}% of limit
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* worst stations */}
      {worstStations.length > 0 && (
        <div className={styles.listSection}>
          <div className={styles.label}>🔴 Danger Stations</div>
          {worstStations.map(s => (
            <div key={s.id} className={styles.stationRow}>
              <div className={styles.stationRowLeft}>
                <div className={styles.stationDot} style={{ background: "#f43f5e" }} />
                <div>
                  <div className={styles.stationName}>{s.location}</div>
                  <div className={styles.stationDistrict}>{s.district}</div>
                </div>
              </div>
              <div className={styles.stationFlags}>
                {s.arsenic != null && s.arsenic > 10  && <span className={styles.flag} style={{ background: "rgba(244,63,94,0.15)", color: "#f43f5e" }}>As</span>}
                {s.uranium != null && s.uranium > 30  && <span className={styles.flag} style={{ background: "rgba(168,85,247,0.15)", color: "#a855f7" }}>U</span>}
                {s.fluoride!= null && s.fluoride> 1.5 && <span className={styles.flag} style={{ background: "rgba(251,191,36,0.15)", color: "#fbbf24" }}>F</span>}
                {s.no3     != null && s.no3     > 45  && <span className={styles.flag} style={{ background: "rgba(96,165,250,0.15)", color: "#60a5fa" }}>NO₃</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className={styles.overviewHint}>
        Click any station marker on the map to inspect all 17 parameters
      </div>
    </div>
  );
}

// ── Station Detail ──
function StationDetail({ onClose }: { onClose?: () => void }) {
  const { selectedStation, setSelectedStation, overviewStats, activeMetric } = useStore();
  if (!selectedStation) return null;

  const s         = selectedStation as any;
  const activeCfg = METRIC_COLORS[activeMetric];
  const activeVal = s[activeMetric];
  const avgPh     = overviewStats?.avg_ph ?? 0;

  const handleClose = () => { setSelectedStation(null); onClose?.(); };

  return (
    <div className={styles.detail}>

      {/* header */}
      <div className={styles.header}>
        <div>
          <div className={styles.label}>Selected Station</div>
          <div className={styles.name}>{s.location}</div>
          <div className={styles.districtTag}>{s.district} · {s.state}</div>
          <span
            className={styles.riskBadge}
            style={{
              background: `${RISK_COLOR[s.overall_risk] || "#64748b"}18`,
              color:       RISK_COLOR[s.overall_risk]   || "#64748b",
              borderColor:`${RISK_COLOR[s.overall_risk] || "#64748b"}44`,
            }}
          >
            {s.overall_risk?.toUpperCase() ?? "UNKNOWN"}
          </span>
        </div>
        <button className={styles.close} onClick={handleClose}>✕</button>
      </div>

      {/* active metric highlight */}
      {activeVal != null && (
        <div className={styles.activeMetricCard} style={{
          background:  `${activeCfg?.getColor(parseFloat(activeVal))}12`,
          borderColor: `${activeCfg?.getColor(parseFloat(activeVal))}44`,
        }}>
          <div className={styles.activeMetricLabel}>
            {activeCfg?.icon} Active Layer — {activeCfg?.label}
          </div>
          <div className={styles.activeMetricVal} style={{ color: activeCfg?.getColor(parseFloat(activeVal)) }}>
            {parseFloat(activeVal).toFixed(2)} {activeCfg?.unit}
          </div>
          {activeCfg?.limit && (
            <div className={styles.activeMetricLimit}>
              {activeCfg.limit} {activeCfg.unit} limit ({activeCfg.label})
            </div>
          )}
        </div>
      )}

      {/* pH gauge */}
      {s.ph != null && (
        <div className={styles.gaugeWrap}>
          <div className={styles.label}>pH Level</div>
          <PhGauge ph={parseFloat(s.ph)} />
          <div className={styles.phComparison}>
            State avg: <strong>{avgPh.toFixed(2)}</strong>
            &nbsp;·&nbsp;
            Deviation: <strong style={{ color: parseFloat(s.ph) - avgPh > 0 ? "#fbbf24" : "#60a5fa" }}>
              {(parseFloat(s.ph) - avgPh > 0 ? "+" : "")}{(parseFloat(s.ph) - avgPh).toFixed(2)}
            </strong>
          </div>
        </div>
      )}

      {/* all 17 metrics grouped */}
      {Object.entries(METRIC_GROUPS).map(([groupKey, group]) => (
        <div key={groupKey} className={styles.metricGroup}>
          <div className={styles.metricGroupHeader} style={{ color: group.color }}>
            {group.label}
          </div>
          {group.metrics.map(metric => {
            const cfg = METRIC_COLORS[metric];
            const val = s[metric];
            return (
              <MetricRow
                key={metric}
                metricKey={metric}
                value={val != null ? parseFloat(val) : null}
                unit={cfg?.unit ?? ""}
                label={cfg?.label ?? metric}
                limit={cfg?.limit ?? null}
                icon={cfg?.icon ?? "•"}
              />
            );
          })}
        </div>
      ))}

      {/* location */}
      <div className={styles.section}>
        <div className={styles.label}>Location</div>
        <div className={styles.infoRow}>
          <span className={styles.infoKey}>Latitude</span>
          <span className={styles.infoVal}>{Number(s.lat).toFixed(4)}° N</span>
        </div>
        <div className={styles.infoRow}>
          <span className={styles.infoKey}>Longitude</span>
          <span className={styles.infoVal}>{Number(s.lon).toFixed(4)}° E</span>
        </div>
        <div className={styles.infoRow}>
          <span className={styles.infoKey}>Year</span>
          <span className={styles.infoVal}>{s.year}</span>
        </div>
      </div>

    </div>
  );
}

// ── Main export ──
interface StationPanelProps {
  mobileClose?: () => void;
}

export default function StationPanel({ mobileClose }: StationPanelProps) {
  const { selectedStation } = useStore();
  return (
    <div className={styles.panel}>
      <DistrictOverview />
      <div className={`${styles.detailSlide} ${selectedStation ? styles.detailVisible : ""}`}>
        <StationDetail onClose={mobileClose} />
      </div>
    </div>
  );
}