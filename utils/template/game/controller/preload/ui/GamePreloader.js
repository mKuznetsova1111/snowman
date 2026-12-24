import styles from "./GamePreloader.module.scss";

export default function GamePreloader({progress = 0, isActive}) {
  const percent = Math.round(Math.max(0, Math.min(1, progress)) * 100);
  if (!isActive) return null;

  return (
    <div className={styles.preloader} role="progressbar" aria-valuenow={percent}>
      <div className={styles.preloader__track}>
        <div className={styles.preloader__fill} style={{"--progress": `${percent}%`}}>
          <div className={styles.preloader__shimmer} />
        </div>
      </div>
    </div>
  );
}
