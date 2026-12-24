import {useCallback, useRef} from "react";
import {useConsumerListener} from "../useConsumerListener";

function useGameEvent(gameName, eventOrList, callback) {
  const listenersRef = useRef([]);
  listenersRef.current = Array.isArray(eventOrList) ? eventOrList : [{event: eventOrList, callback}];

  const onGameEvent = useCallback(
    ({data: {name, event, data} = {}} = {}) => {
      if (name !== gameName) return;

      listenersRef.current.forEach(listener => {
        if (listener.event === event) listener.callback?.(data);
      });
    },
    [gameName],
  );

  useConsumerListener({topic: "game", type: "event", handler: onGameEvent});
}

export {useGameEvent};
