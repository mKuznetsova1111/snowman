import styles from "./DebugPanel.module.scss";
import {useEffect, useState} from "react";

const defaultConfig = [
  {
    isSwitching: false,
    text: ">> Win",
    action: "setWin",
  },
  {
    isSwitching: false,
    text: ">> Lose",
    action: "setLose",
  },
];

export function DebugPanel({config = defaultConfig, style = {}, children}) {
  const [switches, setSwitches] = useState({});
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setIsOpen(new URLSearchParams(window.location.search).get("dbpno") === "true");
  }, []);

  if (!(process.env.NODE_ENV === "development" || process.env.DEV || process.env.DEV_HUD)) {
    return null;
  }

  const handleClick = item => {
    if (item.onClick) {
      item.onClick();
      return;
    }

    const fn = global.window?.[item.action];
    fn?.();
  };

  const togglePanel = () => {
    const nextValue = !isOpen;
    const url = new URL(window.location.href);
    url.searchParams.set("dbpno", String(nextValue));
    window.history.replaceState(window.history.state, "", url);
    setIsOpen(nextValue);
  };

  const toggleSwitch = (item, index) => {
    const nextValue = !switches[index];

    setSwitches(prev => ({
      ...prev,
      [index]: nextValue,
    }));

    if (item.onClick) {
      item.onClick(nextValue);
      return;
    }

    const fn = global.window?.[item.action];
    fn?.(nextValue);
  };

  return (
    <div className={styles.container} style={style}>
      <button
        type="button"
        className={styles.container__toggle}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Свернуть debug-панель" : "Развернуть debug-панель"}
        onClick={togglePanel}
      >
        {isOpen ? "−" : "+"}
      </button>
      {isOpen &&
        config.map((item, index) => {
          if (item.isSwitching) {
            const checked = !!switches[index];

            return (
              <div className={styles.container__switcher__row} key={index}>
                <span className={styles.container__switcher__label}>{item.text}</span>

                <label className={styles.container__switcher}>
                  <input type="checkbox" checked={checked} onChange={() => toggleSwitch(item, index)} />
                  <span className={styles.container__slider} />
                </label>
              </div>
            );
          }

          return (
            <button key={index} onClick={() => handleClick(item)} className={styles.container__debugButton}>
              {item.text}
            </button>
          );
        })}
      {isOpen && children}
    </div>
  );
}
