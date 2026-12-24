import {INITIALIZATION_LEVEL, LOAD_MANIFEST} from "../constants/stateMachine";

class SceneMachine {
  _state = null;

  preloadReleased = false;

  constructor({
    name,
    states = {},
    ignoreNextStates = [],
    preloadState = INITIALIZATION_LEVEL,
    defaultState = LOAD_MANIFEST,
  } = {}) {
    this.name = name;
    this.states = states;
    this.ignoreNextStates = ignoreNextStates;
    this.preloadState = preloadState;
    this.defaultState = defaultState;
    this.state = defaultState;
  }

  get state() {
    return this._state;
  }

  set state(state) {
    if (this.state === state) return;
    this._state = state;
    if (process.env.NODE_ENV === "development") {
      console.log(`%c${this.name}: %c${state}`, "color: red", "color: blue");
    }
  }

  /** Сброс текущего стейта без события (чтобы enqueue стартового стейта прошёл canSetState). */
  clearState() {
    this._state = null;
  }

  canSetState(to, from = this.state) {
    if (to == null || to === from) return false;

    // ещё нет стейта (старт load) — разрешаем любой целевой
    if (from == null) return true;

    const node = this.states?.[from];
    if (!node) return true;

    const {availableStates} = node;
    if (!availableStates || availableStates.length === 0) return true;
    return availableStates.includes(to);
  }

  getNextState(from = this.state) {
    return this.states?.[from]?.nextState ?? null;
  }

  shouldIgnoreNext(state = this.state) {
    return (this.ignoreNextStates ?? []).includes(state);
  }

  isPreloadGate(state = this.state) {
    return !this.preloadReleased && this.preloadState != null && state === this.preloadState;
  }

  releasePreload() {
    this.preloadReleased = true;
  }
}

export {SceneMachine};
