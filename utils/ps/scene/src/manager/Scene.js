import {reportNextLoadError} from "@PS/frontend";
import {baseConsumers} from "@PS/core";
import {AssetsManager} from "../loader/plugins/AssetsManager";
import {GameEventBridge} from "../events/GameEventBridge";
import {SceneMachine} from "./SceneMachine";

class Scene {
  queue = [];
  chain = Promise.resolve();
  loadPromise = null;

  constructor({
    name,
    getLibsPromiseCache,
    ignoreNextStates,
    states,
    preloadState = null,
    onReleaseState,
    defaultState = "loadManifest",
    beforeInit,
    afterInit,
    onLoadPromiseInit,
    onProgress,
    getLibsPromise,
    getWrapperPromise,
  }) {
    this.name = name;
    this.onReleaseState = onReleaseState;
    this.getLibsPromiseCache = getLibsPromiseCache;
    this.getLibsPromise = getLibsPromise;
    this.getWrapperPromise = getWrapperPromise;
    this.beforeInit = beforeInit;
    this.afterInit = afterInit;
    this.onLoadPromiseInit = onLoadPromiseInit;
    this.onProgress = onProgress;

    this.machine = new SceneMachine({
      name,
      states,
      ignoreNextStates,
      preloadState,
      defaultState,
    });
  }

  get state() {
    return this.machine.state;
  }

  get states() {
    return this.machine.states;
  }

  set states(value) {
    this.machine.states = value;
  }

  get ignoreNextStates() {
    return this.machine.ignoreNextStates;
  }

  set ignoreNextStates(value) {
    this.machine.ignoreNextStates = value ?? [];
  }

  get preloadState() {
    return this.machine.preloadState;
  }

  set preloadState(value) {
    this.machine.preloadState = value;
  }

  get promise() {
    if (!this.loadPromise) {
      this.loadPromise = this.load();
      this.onLoadPromiseInit?.(this);
    }
    return this.loadPromise;
  }

  canSetState(state) {
    return this.machine.canSetState(state);
  }

  /** Внутренняя очередь. Снаружи стейт — только bus → onSetState. */
  enqueueState(state) {
    if (state == null) return this.chain;
    this.queue.push(state);
    return this.scheduleRun();
  }

  scheduleRun() {
    this.chain = this.chain
      .then(() => this.runQueue())
      .catch(error => {
        console.warn(`Scene "${this.name}" queue error`, error);
      });
    return this.chain;
  }

  async runQueue() {
    while (this.queue.length) {
      const state = this.queue.shift();
      if (!this.machine.canSetState(state)) continue;

      try {
        await this.applyState(state);
      } catch (error) {
        this.onStateError(state, error);
      }
    }
  }

  /** Mount/remount UI — стейты только через bus → onSetState. */
  async resumeFromPreload() {
    if (!this.wrapper) return;

    const preload = this.machine.preloadState;
    if (preload == null) return;

    if (this.state !== preload) {
      baseConsumers.setGameState({name: this.name, state: preload});
      await this.chain;
      if (this.state !== preload) return;
    }

    this.machine.releasePreload();

    const next = this.machine.getNextState();
    if (next) baseConsumers.setGameState({name: this.name, state: next});
  }

  async applyState(state) {
    if (this.name) AssetsManager.scope = this.name;

    if (!this.wrapper) {
      this.machine.state = state;
      this.onReleaseState?.(this.name, state);
      return;
    }

    const eventData = {state, promise: null};
    this.wrapper.eventBus.dispatchEvent({type: "apply-state", data: eventData});

    this.machine.state = state;
    this.onReleaseState?.(this.name, state);

    await Promise.resolve(eventData.promise);

    // auto-next — внутренняя очередь (не bus), после controller
    if (this.machine.shouldIgnoreNext(state) || this.machine.isPreloadGate(state)) return;

    const next = this.machine.getNextState(state);
    if (next) this.queue.push(next);
  }

  onStateError(state, error) {
    console.warn(`Scene "${this.name}" state "${state}" failed`, error);
    reportNextLoadError(error || state);
  }

  async load() {
    await this.getLibsPromiseCache(this.getLibsPromise);

    const {default: WrapperClass} = await this.getWrapperPromise();

    this.wrapper = WrapperClass.instance;
    this.wrapper.sceneName = this.name;

    if (this.wrapper.storage) this.wrapper.storage.sceneName = this.name;

    this.gameEventBridge = GameEventBridge.attach({eventBus: this.wrapper.eventBus, name: this.name});

    if (this.name) AssetsManager.scope = this.name;

    this.wrapper.eventBus.addEventListener("scene-controller:loading-progress", e => {
      this.onProgress?.(e);
    });

    this.beforeInit?.(this);
    await this.wrapper?.init();
    this.afterInit?.(this);

    const start = this.machine.state;
    this.machine.clearState();
    await this.enqueueState(start);
  }
}

export {Scene};
