import {Scene} from "./Scene";
import {baseProducer} from "@PS/core";
import {reportNextLoadError} from "@PS/frontend";

const PROTECTED_KEYS = new Set([
  "name",
  "onReleaseState",
  "getLibsPromiseCache",
  "machine",
  "queue",
  "chain",
  "loadPromise",
  "wrapper",
]);

class ScenesManager {
  scenes = {};
  updates = {};
  libs = new WeakMap();
  promises = {};

  constructor() {
    this.getLibsPromise = this.getLibsPromise.bind(this);
    this.onSetState = this.onSetState.bind(this);
    this.releaseState = this.releaseState.bind(this);

    baseProducer.getConsumer().on("game:setState:created", this.onSetState);
  }

  /** Единственная внешняя точка смены стейта (bus game:setState). */
  onSetState({data: {name, state} = {}} = {}) {
    const scene = this.scenes[name];
    if (!scene || state == null) return;
    scene.enqueueState(state);
  }

  add(name, config = {}) {
    if (!name) return;

    if (!this.scenes[name]) {
      this.scenes[name] = new Scene({
        name,
        ...config,
        ...this.updates[name],
        onReleaseState: this.releaseState,
        getLibsPromiseCache: this.getLibsPromise,
      });
      delete this.updates[name];
    } else {
      this.updateScene(name, config);
    }

    if (config.needsLoad) {
      this.load(name).catch(error => this.onLoadError(name, error));
    }
  }

  load(name) {
    return this.scenes[name]?.promise;
  }

  updateScene(name, data) {
    if (!data) return;

    const scene = this.scenes[name];
    if (!scene) {
      this.updates[name] = {...this.updates[name], ...data};
      return;
    }

    for (const [key, value] of Object.entries(data)) {
      if (PROTECTED_KEYS.has(key) || key === "state") continue;
      scene[key] = value;
    }
  }

  addStatePromise(name, state) {
    const key = `${name}_${state}`;
    const scene = this.scenes[name];

    // уже в нужном стейте — сразу
    if (scene?.state === state) return Promise.resolve();

    // промис ещё ждут
    const existing = this.promises[key];
    if (existing && !existing.done) return existing.promise;

    let resolve;
    const promise = new Promise(r => {
      resolve = r;
    });
    this.promises[key] = {
      promise,
      done: false,
      resolve: value => {
        this.promises[key].done = true;
        resolve(value);
      },
    };
    return promise;
  }

  releaseState(name, state) {
    baseProducer.send({topic: "game", type: "stateChanged", data: {name, state}});
    this.promises[`${name}_${state}`]?.resolve();
  }

  getLibsPromise(loader) {
    if (!this.libs.has(loader)) this.libs.set(loader, loader());
    return this.libs.get(loader);
  }

  onLoadError(name, error) {
    console.warn(`Scene "${name}" failed to load`, error);
    reportNextLoadError(error || name);
  }
}

const scenesManager = new ScenesManager();

export {ScenesManager, scenesManager};
