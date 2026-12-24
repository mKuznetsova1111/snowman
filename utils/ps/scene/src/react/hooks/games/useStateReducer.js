import {useEffect} from "react";
import {baseConsumers} from "../../../../../core";

/**
 * @deprecated React не владеет стейтом. Используй useBaseGame / useGameStateChange.
 * Оставлен как thin-proxy: state → bus setGameState (ScenesManager.onSetState).
 */
function useStateReducer(name, _reducers, _ignoreNextStates, _setState, state) {
  useEffect(() => {
    if (name == null || state == null) return;
    baseConsumers.setGameState({name, state});
  }, [name, state]);
}

export {useStateReducer};
