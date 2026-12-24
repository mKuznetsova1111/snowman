import {useEffect, useState} from "react";
import {LOSING, WINNING} from "@PS/scene";
import {DebugPanel} from "@/components/baseComponents/debug/debugPanel/DebugPanel";

/**
 * Unmount Scene → useDestroyGame → RESET.
 * Remount → resumeFromPreload → preloadState → next.
 * setState → bus → ScenesManager.enqueueState.
 */
export const gameDebugConfig = [
  <% if (engine === "threejs") { %>{
    isSwitching: true,
    text: "Orbit controls",
    onClick: isEnabled => window.turnOnOrbits?.(isEnabled),
  },
  <% } %>
  // {text: "myAction", onClick: () => {}},
  {
    text: "Log Stats",
    onClick: () => window.__performanceAnalysis?.logStatistics?.(),
  },
];

const isDebugHud = process.env.NODE_ENV === "development" || process.env.DEV || process.env.DEV_HUD;

export function useGameDebugApi(sceneData) {
  const setState = sceneData?.setState;

  useEffect(() => {
    if (!isDebugHud || !setState) return;

    window.setLose = () => setState(LOSING);
    window.setWin = () => setState(WINNING);

    return () => {
      delete window.setLose;
      delete window.setWin;
    };
  }, [setState]);
}

export function GameDebugHud({children, config = [], style = {top: "2%", right: 0, left: "auto"}}) {
  const [mounted, setMounted] = useState(true);

  return (
    <>
      {mounted && children}
      <DebugPanel
        config={[
          {
            text: mounted ? "Unmount" : "Mount",
            onClick: () => setMounted(v => !v),
          },
          {text: "setWin", onClick: () => window.setWin?.()},
          {text: "setLose", onClick: () => window.setLose?.()},
          ...gameDebugConfig,
          ...config,
        ]}
        style={style}
      />
    </>
  );
}
