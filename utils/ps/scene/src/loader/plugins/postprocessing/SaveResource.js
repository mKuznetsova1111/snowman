import {AssetsManager} from "../AssetsManager";

class SaveResource {
  static check() {
    return true;
  }

  static apply({settings, resource, space}) {
    AssetsManager.addAssetToLib(resource, settings.name, settings.assetType ?? settings.type, space);
  }
}

export {SaveResource};
