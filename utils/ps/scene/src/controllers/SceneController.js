import {Loader} from "@/utils/ps/scene/src/loader/Loader";
import {AssetsManager} from "@/utils/ps/scene/src/loader/plugins/AssetsManager";
import {getIsDebug} from "@/utils/ps/core/src/versions/getIsDebug";
import {GameSpaceStore} from "../gameSpace/GameSpaceStore";

class SceneController {
  manifest;

  storage;

  eventBus;

  container;

  debug = getIsDebug();

  _size = {width: 0, height: 0};

  decorators = [];

  /**
   * Hooks расширяют controller без переопределения его методов.
   */
  hooks = {};

  constructor({storage, eventBus} = {}) {
    this.update = this.update.bind(this);
    this.onLoad = this.onLoad.bind(this);
    this.onManifestLoaded = this.onManifestLoaded.bind(this);
    this.onLoadingProgress = this.onLoadingProgress.bind(this);
    this.onLoadingManifestProgress = this.onLoadingManifestProgress.bind(this);

    this.storage = storage;
    this.eventBus = eventBus;
  }

  init() {
    this.decorators.forEach(Decorator => new Decorator(this));
  }

  appendContainer(container) {
    this.container = container;
    this.eventBus.dispatchEvent({type: "scene-controller:append", data: {container}});
  }

  update() {}

  /**
   * Подписывает callback и возвращает функцию удаления.
   *
   * @example
   * const remove = controller.addHook("update", () => controls.update());
   */
  addHook(type, callback) {
    const hooks = (this.hooks[type] ??= new Set());
    hooks.add(callback);
    return () => hooks.delete(callback);
  }

  /**
   * Вызывает callbacks lifecycle hook.
   */
  runHooks(type, ...args) {
    this.hooks[type]?.forEach(callback => callback(...args));
  }

  beforeUpdate() {
    this.runHooks("before-update");
  }

  afterUpdate() {
    this.runHooks("after-update");
  }

  destroy() {
    this.runHooks("destroy");
  }

  loadingSelect() {
    return Promise.all([this.preloadAssets(), this.preloadGameSpace()]);
  }

  get assetSpace() {
    return this.storage?.sceneName || AssetsManager.GLOBAL;
  }

  preloadAssets() {
    return Loader.load(this.storage.preload ?? [], {
      onLoad: this.onLoad,
      onProgress: this.onLoadingProgress,
      space: this.assetSpace,
    });
  }

  async preloadGameSpace() {
    const {
      storage,
      storage: {gameSpace},
    } = this;

    if (gameSpace && gameSpace.name) {
      await GameSpaceStore.init();

      const gameStore = GameSpaceStore.get(gameSpace.name);
      gameStore.init(gameSpace);

      storage.gameStore = gameStore;
      storage.gameSpace = gameStore.gameSpace;
    }
  }

  onLoad() {
    this.eventBus.dispatchEvent({
      type: "scene-controller:loaded",
    });
  }

  loadManifestSelect() {
    return Loader.load(
      [
        {
          subtype: "base",
          type: "json",
          name: "settings",
          url: this.storage.manifestLink,
        },
      ],
      {
        onLoad: this.onManifestLoaded,
        onProgress: this.onLoadingManifestProgress,
        space: this.assetSpace,
      },
    );
  }

  onLoadingProgress({itemsLoaded, itemsTotal}) {
    this.eventBus.dispatchEvent({
      type: "scene-controller:loading-progress",
      data: {
        progress: itemsLoaded / itemsTotal,
        itemsLoaded,
        itemsTotal,
      },
    });
  }

  onLoadingManifestProgress({itemsLoaded, itemsTotal}) {
    this.eventBus.dispatchEvent({
      type: "scene-controller:loading-manifest-progress",
      data: {
        progress: itemsLoaded / itemsTotal,
        itemsLoaded,
        itemsTotal,
      },
    });
  }

  onManifestLoaded() {
    if (this.storage._data) return;
    this.storage.data = AssetsManager.getAssetFromLib("settings", "json", this.assetSpace);
  }
}

export {SceneController};
