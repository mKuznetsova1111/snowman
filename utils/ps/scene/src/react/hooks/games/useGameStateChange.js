import {useCallback, useEffect, useRef} from "react";
import {useConsumerListener} from "../useConsumerListener";
import {scenesManager} from "../../../manager/ScenesManager";

function useGameStateChange(gameName, _onStateChange) {
  const onStateChangeRef = useRef(_onStateChange);
  onStateChangeRef.current = _onStateChange;

  const onStateChange = useCallback(
    ({data: {name, state}}) => {
      if (name !== gameName) return;
      onStateChangeRef.current?.(state);
    },
    [gameName]
  );

  useEffect(() => {
    const state = scenesManager.scenes[gameName]?.state;
    if (state != null) onStateChangeRef.current?.(state);
  }, [gameName]);

  useConsumerListener({topic: "game", type: "stateChanged", handler: onStateChange});
}

export {useGameStateChange};
