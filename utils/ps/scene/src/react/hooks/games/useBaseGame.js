import {useCallback, useEffect, useRef, useState} from "react";
import {useDestroyGame} from "./useDestroyGame";
import {scenesManager} from "../../../manager/ScenesManager";
import {useGameStateChange} from "./useGameStateChange";
import {useStats} from "./useStats";
import {baseConsumers} from "../../../../../core";
import {useDispatch} from "react-redux";

function useBaseGame({name = "unknown", onDestroyed} = {}) {
  const scene = scenesManager.scenes[name];
  const [wrapper, setWrapper] = useState(() => scene?.wrapper);
  const containerRef = useRef();
  const [state, setState] = useState(() => scene?.state ?? null);
  const dispatch = useDispatch();
  useGameStateChange(name, setState);
  useDestroyGame({wrapper, name, onDestroyed});

  const setGameState = useCallback(nextState => baseConsumers.setGameState({name, state: nextState}), [name]);

  const connectWrapper = useCallback(nextWrapper => {
    if (!nextWrapper || !containerRef.current) return;
    nextWrapper.appendContainer(containerRef.current);
    setWrapper(nextWrapper);
  }, []);

  useEffect(() => {
    connectWrapper(scenesManager.scenes[name]?.wrapper);
  }, [name, connectWrapper]);

  useEffect(() => {
    scenesManager.scenes[name]?.resumeFromPreload?.();
  }, [name]);

  return {
    state,
    setState: setGameState,
    scene,
    containerRef,
    wrapper,
    setWrapper,
    connectWrapper,
    dispatch,
    stats: useStats(wrapper),
  };
}

export {useBaseGame};
