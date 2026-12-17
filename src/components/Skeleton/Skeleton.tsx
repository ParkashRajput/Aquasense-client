import styles from "./Skeleton.module.css";

interface SkeletonProps {
  width?:  string;
  height?: string;
  radius?: string;
  className?: string;
}

export function Skeleton({ width = "100%", height = "16px", radius = "4px", className = "" }: SkeletonProps) {
  return (
    <div
      className={`${styles.skeleton} ${className}`}
      style={{ width, height, borderRadius: radius }}
    />
  );
}

export function SidebarSkeleton() {
  return (
    <div className={styles.sidebarSkel}>
      <div className={styles.skelSection}>
        <Skeleton height="10px" width="60%" />
        <Skeleton height="28px" width="40%" radius="4px" />
        <Skeleton height="6px" />
      </div>
      <div className={styles.skelSection}>
        <Skeleton height="10px" width="50%" />
        <div className={styles.skelGrid}>
          <Skeleton height="58px" radius="8px" />
          <Skeleton height="58px" radius="8px" />
          <Skeleton height="58px" radius="8px" />
          <Skeleton height="58px" radius="8px" />
        </div>
      </div>
      <div className={styles.skelSection}>
        <Skeleton height="10px" width="40%" />
        <Skeleton height="36px" radius="6px" />
      </div>
      <div className={styles.skelSection}>
        <Skeleton height="10px" width="55%" />
        {[0,1,2].map(i => (
          <Skeleton key={i} height="38px" radius="6px" />
        ))}
      </div>
    </div>
  );
}