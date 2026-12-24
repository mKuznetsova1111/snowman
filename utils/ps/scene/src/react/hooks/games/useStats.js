import {useEffect, useState} from "react";
import {eventSubscription} from "utils/ps/core";

const emptyStats = {values: {score: 0, moves: 0}, records: {}, timers: {}};

export function useStats(wrapper) {
  const [stats, setStats] = useState(emptyStats);

  useEffect(() => {
    const gameStats = wrapper?.storage?.gameStats;
    if (!gameStats) return;

    setStats(gameStats.snapshot());

    const changeEvent = gameStats.changeEvent;
    if (!changeEvent) return;

    return eventSubscription({
      target: wrapper.eventBus,
      callbacksBus: [{event: changeEvent, callback: ({data}) => setStats(data)}],
    });
  }, [wrapper]);

  return stats;
}
