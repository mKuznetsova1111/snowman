import React, {useEffect, useState} from "react";
import classNames from "classnames";
import styles from "./GameLoader.module.scss";

export default function GameLoader({progress = 0, isActive, className}) {
  const clamped = Math.max(0, Math.min(1, Number(progress) || 0));
  const percent = Math.round(clamped * 100);
  const shouldShow = typeof isActive === "boolean" ? isActive : clamped < 1;

  const [mounted, setMounted] = useState(shouldShow);
  const [visible, setVisible] = useState(shouldShow);

  useEffect(() => {
    if (shouldShow) {
      setMounted(true);
      const id = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(id);
    }

    setVisible(false);
    const t = setTimeout(() => setMounted(false), 300);
    return () => clearTimeout(t);
  }, [shouldShow]);

  if (!mounted) return null;

  return (
    <div
      className={classNames(styles.gameLoader, visible && styles.gameLoader_visible, className)}
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={styles.gameLoader__track}>
        <div className={styles.gameLoader__fill} style={{"--progress": `${percent}%`}} />
      </div>
      <div className={styles.gameLoader__percent}>{`${percent}%`}</div>
    </div>
  );
}
