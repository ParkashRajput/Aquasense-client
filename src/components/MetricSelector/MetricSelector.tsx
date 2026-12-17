import { useRef } from "react";
import { useStore } from "../../store/useStore";
import { METRIC_GROUPS, METRIC_COLORS } from "../../utils/metricColors";
import type { MetricKey } from "../../types";
import styles from "./MetricSelector.module.css";

export default function MetricSelector() {
  const { activeMetric, setActiveMetric } = useStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (scrollRef.current) {
      scrollRef.current.scrollLeft += e.deltaY * 0.8;
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.scroll} ref={scrollRef} onWheel={handleWheel}>
        {Object.entries(METRIC_GROUPS).map(([groupKey, group]) => (
          <div key={groupKey} className={styles.group}>
            <span className={styles.groupDivider} style={{ color: group.color }}>
              {group.label}
            </span>
            {group.metrics.map(metric => {
              const cfg    = METRIC_COLORS[metric];
              const active = activeMetric === metric;
              return (
                <button
                  key={metric}
                  className={`${styles.btn} ${active ? styles.active : ""}`}
                  style={active ? {
                    borderColor: group.color,
                    color:       group.color,
                    background:  `${group.color}15`,
                  } : {}}
                  onClick={() => setActiveMetric(metric as MetricKey)}
                  title={`${cfg.label}${cfg.unit ? ` (${cfg.unit})` : ""}${cfg.limit ? ` · Limit: ${cfg.limit}` : ""}`}
                >
                  <span className={styles.icon}>{cfg.icon}</span>
                  <span className={styles.label}>{cfg.label}</span>
                  {cfg.unit && <span className={styles.unit}>{cfg.unit}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}