import {ignoreNextStates, states, INITIALIZATION_LEVEL, activeStates} from "./src/states";

/**
 * Конфиг сцены для scenesManager.add(name, getLoadData()).
 * preloadState — gate: auto-next стоп; UI mount → resumeFromPreload → nextState.
 */
export const GameMachine = {
  name: "<%= className %>",
  states,
  ignoreNextStates,
  preloadState: INITIALIZATION_LEVEL,
};

export const <%= ClassName %> = GameMachine;

export {states, ignoreNextStates, activeStates, INITIALIZATION_LEVEL};
