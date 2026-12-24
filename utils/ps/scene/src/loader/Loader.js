import {Manager} from "./managers/Manager";
import {baseManager} from "./plugins/base/BaseManager";
import {AssetsManager} from "./plugins/AssetsManager";

class Loader {
  static _manager = {
    base: baseManager,
  };

  static registerManager(manager, key = manager.name) {
    this._manager[key] = manager;
  }

  static load(manifest, {onLoad, onProgress, externalData, space} = {}) {
    const targetSpace = space ?? AssetsManager.scope;
    const manager = new Manager({onLoad, onProgress, space: targetSpace});

    const pending = manifest.filter(a => !AssetsManager.isAssetIsRegistered(a.name, a.type, targetSpace));
    if (!pending.length) return Promise.resolve();

    for (const assetData of pending) {
      const LoaderCls = this.getLoaderCls(assetData);
      if (!LoaderCls) continue;

      let loader = manager.getLoader(LoaderCls);
      if (!loader) {
        loader = new LoaderCls(manager, externalData);
        manager.addLoader(LoaderCls, loader);
      }
      loader.load(assetData);
    }

    return manager.promise;
  }

  static getLoaderCls(data) {
    return Loader._manager[data.subtype]?.getLoader(data);
  }
}

export {Loader};
