import {getLogger} from "@/utils/ps/core/src/utils/getLogger";
import {AssetSpace} from "./AssetSpace";

const GLOBAL = "global";

class AssetsManager {
  static GLOBAL = GLOBAL;
  static spaces = new Map([[GLOBAL, new AssetSpace(GLOBAL)]]);
  static scope = GLOBAL;

  static getSpace(name = this.scope) {
    const key = name || GLOBAL;
    if (!this.spaces.has(key)) this.spaces.set(key, new AssetSpace(key));
    return this.spaces.get(key);
  }

  // Удобный доступ к текущему пространству (для параллельной загрузки лучше передавать space явно)
  static get currentSpace() {
    return this.getSpace();
  }

  static get lib() {
    return this.getSpace().lib;
  }

  static set lib(value) {
    this.getSpace().lib = value ?? {};
  }

  static getLib() {
    return this.lib;
  }

  static getType(type) {
    return this.lib[type];
  }

  static isAssetIsRegistered(id, type = "base", space) {
    return this.getSpace(space).has(id, type);
  }

  static getAssetFromLib(id, type = "base", space) {
    const current = this.getSpace(space);
    const item =
      current.getAsset(id, type) ?? (current.name !== GLOBAL ? this.getSpace(GLOBAL).getAsset(id, type) : null);

    if (item) return item;
    getLogger("warn")("getAssetFromLib: there's no such LibAsset:", id, type, `[${current.name}]`);
    return null;
  }

  static getGlobalAsset(id, space) {
    const current = this.getSpace(space);
    const item = current.find(id) ?? (current.name !== GLOBAL ? this.getSpace(GLOBAL).find(id) : null);

    if (item) return item;
    getLogger("warn")("getAssetFromLib: there's no such LibAsset:", id, `[${current.name}]`);
    return null;
  }

  static addAssetToLib(item, id, type = "base", space) {
    this.getSpace(space).addAsset(item, id, type);
  }

  static removeAssetById(id, type, isDiscard, space) {
    this.getSpace(space).remove(id, type, isDiscard);
  }

  static clearAllAssets() {
    for (const space of this.spaces.values()) space.clear();
    this.spaces = new Map([[GLOBAL, new AssetSpace(GLOBAL)]]);
    this.scope = GLOBAL;
  }

  // Безопасный scoped-блок (полезно при параллельной загрузке)
  static withScope(name, fn) {
    const prev = this.scope;
    this.scope = name;
    try {
      return fn();
    } finally {
      this.scope = prev;
    }
  }
}

export {AssetsManager, AssetSpace};
