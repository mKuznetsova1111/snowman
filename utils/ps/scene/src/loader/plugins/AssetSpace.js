import {getLogger} from "@/utils/ps/core/src/utils/getLogger";

class AssetSpace {
  constructor(name) {
    this.name = name;
    this.lib = {};
  }

  has(id, type = "base") {
    return !!this.lib[type]?.assets?.[id];
  }

  getAsset(id, type = "base") {
    return this.lib[type]?.assets?.[id]?.item ?? null;
  }

  /** поиск id по всем type */
  find(id) {
    for (const {assets} of Object.values(this.lib)) {
      if (assets?.[id]) return assets[id].item;
    }
    return null;
  }

  addAsset(item, id, type = "base") {
    if (!this.lib[type]) this.lib[type] = {type, assets: {}};
    if (this.lib[type].assets[id]) {
      getLogger("warn")("Lib Asset exists", id, type, `[${this.name}]`);
    }
    this.lib[type].assets[id] = {item};
    if (item && typeof item === "object") item.$assetid = id;
  }

  remove(id, type, discard) {
    const entry = this.lib[type]?.assets?.[id];
    if (!entry) {
      console.warn(`Trying to remove an unregistered Asset from the Lib ${id}`);
      return;
    }
    delete this.lib[type].assets[id];
    if (discard && typeof entry.item?.discard === "function") entry.item.discard();
  }

  clear() {
    for (const {assets} of Object.values(this.lib)) {
      for (const id of Object.keys(assets || {})) {
        const item = assets[id]?.item;
        if (typeof item?.destroy === "function") {
          item.destroy({children: true, texture: true, baseTexture: true});
        } else if (typeof item?.discard === "function") {
          item.discard();
        }
      }
    }
    this.lib = {};
  }
}

export {AssetSpace};
