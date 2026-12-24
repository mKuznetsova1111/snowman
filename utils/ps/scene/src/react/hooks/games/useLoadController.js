import {useEffect} from "react";
import {scenesManager} from "utils/ps/scene/src/manager/ScenesManager";
import {ignoreNextStates as ignoreStates, states as stateMachine} from "../../../constants/stateMachine";

/**
 * @deprecated Используй game preload (`preload/src/preloadConfig.js` + `gameLoadingQuery`) и `QueryLoader`.
 * Регистрация/load сцены — через `scenesManager.add` / `load` / `addStatePromise` в query, не из React-эффекта.
 */
function useLoadController({
  states = stateMachine,
  ignoreNextStates = ignoreStates,

  name = "unknown",
  beforeInit,
  afterInit,
  onLoadPromiseInit,
  onProgress,
  needsLoad = true,
  getLibsPromise = Promise.resolve(),
  getWrapperPromise = Promise.resolve({default: null}),
} = {}) {
  useEffect(() => {
    scenesManager.add(name, {
      needsLoad,
      states,
      ignoreNextStates,
      getLibsPromise,
      getWrapperPromise,
      onLoadPromiseInit,
      onProgress,
      beforeInit,
      afterInit,
    });

    return () => {
      scenesManager.updateScene(name, {
        onLoadPromiseInit: null,
        onProgress: null,
        beforeInit: null,
        afterInit: null,
      });
    };
  }, []);
}

export {useLoadController};
