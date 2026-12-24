const LOAD_MANIFEST = "loadManifest";
const LOADING = "loading";
const LOAD_COMPLETE = "loadComplete";
const INITIALIZATION = "initialization";
const INITIALIZATION_COMPLETE = "initializationComplete";
const INITIALIZATION_LEVEL = "initializationLevel";
const SHOWING = "showing";
const SHOWING_COMPLETE = "showingComplete";
const PLAYING = "playing";
const PAUSED = "paused";
const LOSING = "losing";
const WINNING = "winning";
const LOSE = "lose";
const WIN = "win";
const RESET = "reset";

const states = {
  [LOAD_MANIFEST]: {availableStates: [LOADING, RESET], nextState: LOADING},
  [LOADING]: {availableStates: [LOAD_COMPLETE, RESET], nextState: LOAD_COMPLETE},
  [LOAD_COMPLETE]: {availableStates: [INITIALIZATION, RESET], nextState: INITIALIZATION},
  [INITIALIZATION]: {availableStates: [INITIALIZATION_COMPLETE, RESET], nextState: INITIALIZATION_COMPLETE},
  [INITIALIZATION_COMPLETE]: {availableStates: [INITIALIZATION_LEVEL, LOSE, RESET], nextState: INITIALIZATION_LEVEL},
  [INITIALIZATION_LEVEL]: {availableStates: [SHOWING, RESET], nextState: SHOWING},
  [SHOWING]: {availableStates: [SHOWING_COMPLETE, RESET], nextState: SHOWING_COMPLETE},
  [SHOWING_COMPLETE]: {availableStates: [PLAYING, RESET], nextState: PLAYING},
  [PLAYING]: {availableStates: [LOSING, WINNING, PAUSED, RESET]},
  [PAUSED]: {availableStates: [PLAYING, RESET], nextState: PLAYING},
  [LOSING]: {availableStates: [LOSE, RESET], nextState: LOSE},
  [WINNING]: {availableStates: [WIN, RESET], nextState: WIN},
  [LOSE]: {availableStates: [INITIALIZATION_LEVEL, RESET], nextState: INITIALIZATION_LEVEL},
  [WIN]: {availableStates: [INITIALIZATION_LEVEL, RESET], nextState: INITIALIZATION_LEVEL},
  [RESET]: {availableStates: [INITIALIZATION_LEVEL]},
};

const ignoreNextStates = [PLAYING, PAUSED, LOSE, WIN, RESET];
const activeStates = [INITIALIZATION_LEVEL, SHOWING, SHOWING_COMPLETE, PLAYING, LOSING, WINNING];

export {
  WIN,
  LOSE,
  WINNING,
  LOSING,
  PLAYING,
  SHOWING_COMPLETE,
  SHOWING,
  INITIALIZATION_LEVEL,
  INITIALIZATION_COMPLETE,
  INITIALIZATION,
  LOAD_COMPLETE,
  LOADING,
  PAUSED,
  LOAD_MANIFEST,
  RESET,
  states,
  ignoreNextStates,
  activeStates,
};
