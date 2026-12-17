import { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Cell, ReferenceLine,
  ScatterChart, Scatter, ZAxis,
} from "recharts";
import { useStations } from "../../hooks/useStations";
import { useStore } from "../../store/useStore";
import { useMetricStats } from "../../hooks/useMetrics";
import { api } from "../../api";
import { METRIC_COLORS } from "../../utils/metricColors";
import type { DistrictStats } from "../../types";
import styles from "./AnalyticsBar.module.css";

const RISK_COLOR: Record<string, string> = {
  Safe:    "#4ade80",
  Warning: "#fbbf24",
  Danger:  "#f43f5e",
};

// ── Custom tooltip ──
const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className={styles.tooltip}>
      <div className={styles.tooltipLabel}>{label}</div>
      {payload.map((p: any, i: number) => (
        <div key={i} className={styles.tooltipVal} style={{ color: p.color || p.fill }}>
          {p.name}: {typeof p.value === "number" ? p.value.toFixed(2) : p.value}
        </div>
      ))}
    </div>
  );
};

export default function AnalyticsBar() {
  const [tab, setTab] = useState<"distribution" | "districts" | "histogram" | "worst">("distribution");
  const { data: stations }       = useStations();
  const { activeMetric }         = useStore();
  const { stats: metricStats }   = useMetricStats();
  const [districtData, setDistrictData] = useState<DistrictStats[]>([]);
  const cfg = METRIC_COLORS[activeMetric];

  const features = stations?.features ?? [];

  // fetch district stats when metric changes
  useEffect(() => {
    api.getDistrictStats(activeMetric).then(setDistrictData);
  }, [activeMetric]);

  // ── distribution data (safe/warning/danger) ──
  const distData = [
    { name: "Safe",    count: metricStats?.safe_count    ?? 0, color: "#4ade80" },
    { name: "Warning", count: metricStats?.warning_count ?? 0, color: "#fbbf24" },
    { name: "Danger",  count: metricStats?.danger_count  ?? 0, color: "#f43f5e" },
  ];

  // ── histogram bins ──
  const BINS    = 16;
  const minVal  = metricStats?.min_val ?? 0;
  const maxVal  = metricStats?.max_val ?? 1;
  const binSize = (maxVal - minVal) / BINS || 1;

  const histData = Array.from({ length: BINS }, (_, i) => {
    const lo  = minVal + i * binSize;
    const hi  = lo + binSize;
    const cnt = features.filter(f => {
      const v = parseFloat((f.properties as any)?.[activeMetric] ?? "NaN");
      return !isNaN(v) && v >= lo && v < hi;
    }).length;
    return {
      range: lo.toFixed(1),
      count: cnt,
      color: cfg?.getColor(lo + binSize / 2) ?? "#64748b",
    };
  });

  // ── worst stations ──
  const worstStations = features
    .map(f => {
      const p   = f.properties as any;
      const val = parseFloat(p[activeMetric] ?? "NaN");
      return { id: p.id, location: p.location, district: p.district, val, risk: p[`${activeMetric}_status`] || "Unknown" };
    })
    .filter(s => !isNaN(s.val) && (s.risk === "Danger" || s.risk === "Warning"))
    .sort((a, b) => b.val - a.val)
    .slice(0, 10);

  // ── district chart (top 10 by avg) ──
  const topDistricts = districtData.slice(0, 12).map(d => ({
    name:  d.district.length > 9 ? d.district.slice(0, 9) + "…" : d.district,
    full:  d.district,
    avg:   d.avg,
    color: cfg?.getColor(d.avg) ?? "#64748b",
    safe:  d.safe_pct,
  }));

  const tabs = [
    { key: "distribution", label: "Risk Split"    },
    { key: "districts",    label: "By District"   },
    { key: "histogram",    label: "Distribution"  },
    { key: "worst",        label: "⚠ Worst"       },
  ] as const;

  return (
    <div className={styles.bar}>
      <div className={styles.tabRow}>
        {tabs.map(t => (
          <button
            key={t.key}
            className={`${styles.tab} ${tab === t.key ? styles.active : ""}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}

        {/* metric summary pill */}
        {metricStats && (
          <div className={styles.metricPill}>
            <span className={styles.metricPillIcon}>{cfg?.icon}</span>
            <span className={styles.metricPillLabel}>{cfg?.label}</span>
            <span className={styles.metricPillAvg}>
              avg {metricStats.avg.toFixed(2)}{cfg?.unit}
            </span>
            {cfg?.limit && (
              <span
                className={styles.metricPillLimit}
                style={{ color: metricStats.danger_count > 0 ? "#f43f5e" : "#fbbf24" }}
              >
                limit {cfg.limit}{cfg.unit}
              </span>
            )}
          </div>
        )}
      </div>

      <div className={styles.content}>

        {/* ── Risk Split ── */}
        {tab === "distribution" && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={distData} margin={{ top: 8, right: 16, left: -20, bottom: 4 }}>
              <XAxis
                dataKey="name"
                tick={{ fill: "var(--muted)", fontSize: 11, fontFamily: "var(--font-mono)" }}
                axisLine={false} tickLine={false}
              />
              <YAxis
                tick={{ fill: "var(--muted)", fontSize: 10, fontFamily: "var(--font-mono)" }}
                axisLine={false} tickLine={false}
              />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} name="Stations">
                {distData.map((d, i) => <Cell key={i} fill={d.color} fillOpacity={0.85} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}

        {/* ── By District ── */}
        {tab === "districts" && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topDistricts} margin={{ top: 8, right: 16, left: -20, bottom: 4 }}>
              <XAxis
                dataKey="name"
                tick={{ fill: "var(--muted)", fontSize: 9, fontFamily: "var(--font-mono)" }}
                axisLine={false} tickLine={false}
                interval={0}
                angle={-20}
                textAnchor="end"
                height={36}
              />
              <YAxis
                tick={{ fill: "var(--muted)", fontSize: 10, fontFamily: "var(--font-mono)" }}
                axisLine={false} tickLine={false}
              />
              <Tooltip
                content={({ active, payload }: any) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload;
                  return (
                    <div className={styles.tooltip}>
                      <div className={styles.tooltipLabel}>{d.full}</div>
                      <div className={styles.tooltipVal} style={{ color: d.color }}>
                        Avg: {d.avg.toFixed(2)} {cfg?.unit}
                      </div>
                      <div className={styles.tooltipVal} style={{ color: "#4ade80" }}>
                        Safe: {d.safe.toFixed(1)}%
                      </div>
                    </div>
                  );
                }}
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
              />
              {cfg?.limit && (
                <ReferenceLine
                  y={cfg.limit}
                  stroke="#fbbf24"
                  strokeDasharray="4 3"
                  strokeWidth={1.5}
                  label={{ value: `Limit`, position: "right", fontSize: 9, fill: "#fbbf24", fontFamily: "var(--font-mono)" }}
                />
              )}
              <Bar dataKey="avg" radius={[3, 3, 0, 0]} name={cfg?.label ?? activeMetric}>
                {topDistricts.map((d, i) => <Cell key={i} fill={d.color} fillOpacity={0.85} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}

        {/* ── Histogram ── */}
        {tab === "histogram" && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={histData} margin={{ top: 8, right: 16, left: -20, bottom: 4 }}>
              <XAxis
                dataKey="range"
                tick={{ fill: "var(--muted)", fontSize: 9, fontFamily: "var(--font-mono)" }}
                axisLine={false} tickLine={false}
                interval={2}
              />
              <YAxis
                tick={{ fill: "var(--muted)", fontSize: 10, fontFamily: "var(--font-mono)" }}
                axisLine={false} tickLine={false}
              />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
              {cfg?.limit && (
                <ReferenceLine
                  x={cfg.limit.toFixed(1)}
                  stroke="#fbbf24"
                  strokeDasharray="4 3"
                  strokeWidth={1.5}
                  label={{ value: `Limit ${cfg.limit}`, position: "top", fontSize: 9, fill: "#fbbf24", fontFamily: "var(--font-mono)" }}
                />
              )}
              <Bar dataKey="count" radius={[2, 2, 0, 0]} name="Stations">
                {histData.map((d, i) => <Cell key={i} fill={d.color} fillOpacity={0.8} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}

        {/* ── Worst Stations Table ── */}
        {tab === "worst" && (
          <div className={styles.tableWrap}>
            {worstStations.length === 0 ? (
              <div className={styles.allSafe}>
                ✅ All stations within safe range for {cfg?.label}
              </div>
            ) : (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Station</th>
                    <th>District</th>
                    <th>{cfg?.label} ({cfg?.unit})</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {worstStations.map((s, i) => (
                    <tr key={s.id}>
                      <td className={styles.idx}>{i + 1}</td>
                      <td>{s.location}</td>
                      <td className={styles.districtCell}>{s.district}</td>
                      <td
                        className={styles.mono}
                        style={{ color: cfg?.getColor(s.val) ?? "#64748b" }}
                      >
                        {s.val.toFixed(2)}
                      </td>
                      <td>
                        <span
                          className={styles.riskBadge}
                          style={{
                            background: `${RISK_COLOR[s.risk] || "#64748b"}18`,
                            color:       RISK_COLOR[s.risk]    || "#64748b",
                          }}
                        >
                          {s.risk}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

      </div>
    </div>
  );
}