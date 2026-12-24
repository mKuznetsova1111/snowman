import {BaseDecorator} from "../BaseDecorator";
import {baseConsumers} from "@PS/core";

/**
 * Executor стейта на wrapper/controller.
 * Смена стейта снаружи — только через bus:
 *   baseConsumers.setGameState → ScenesManager.onSetState → Scene → apply-state
 * request-state тоже уходит в bus (не меняет controller напрямую).
 */
class State extends BaseDecorator {
  _state = "";

  _controller;

  _eventBus;

  _wrapper;

  statePromise;

  constructor(wrapper) {
    super();
    const {controller, eventBus} = wrapper;

    this.onRequestState = this.onRequestState.bind(this);
    this.onApplyState = this.onApplyState.bind(this);
    this.update = this.update.bind(this);

    this._wrapper = wrapper;
    this._controller = controller;
    this._eventBus = eventBus;

    this.define(wrapper, "statePromise", () => this.statePromise);
    this.define(controller, "state", () => this._state);

    eventBus.addEventListener("request-state", this.onRequestState);
    eventBus.addEventListener("apply-state", this.onApplyState);

    this.state = "idle";
  }

  onRequestState({data: {state}}) {
    const name = this._wrapper.sceneName;
    if (!name) {
      console.warn("[State] request-state: wrapper.sceneName is missing");
      return;
    }
    baseConsumers.setGameState({name, state});
  }

  /** Только от Scene.applyState — прогон controller *Select */
  onApplyState({data}) {
    this.changeState(data.state);
    data.promise = this.statePromise;
  }

  update() {
    this._controller.update();
    requestAnimationFrame(this.update);
  }

  changeState(state) {
    this.state = state;
  }

  set state(state) {
    if (this._state === state) return;
    this._state = state;
    this.onStateChanged(this._state);
  }

  onStateChanged(state) {
    this.statePromise = new Promise(async resolve => {
      this._eventBus.dispatchEvent({
        type: "state-adapter:state-change",
        data: {state, statePromise: this.statePromise},
      });
      await (this._controller[`${state}Select`]?.call(this._controller) ?? Promise.resolve());
      this._eventBus.dispatchEvent({
        type: "state-adapter:state-changed",
        data: {state, statePromise: this.statePromise},
      });
      resolve();
    });
  }
}

export {State};
