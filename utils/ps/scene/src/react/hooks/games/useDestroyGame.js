import {useEffect} from "react";
import {baseConsumers} from "../../../../../core";
import {RESET} from "../../../constants/stateMachine";

function useDestroyGame({name, onDestroyed}) {
  useEffect(
    () => () => {
      baseConsumers.setGameState({name, state: RESET});
      onDestroyed?.();
    },
    [name]
  );
}

export {useDestroyGame};
