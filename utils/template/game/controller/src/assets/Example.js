import {Base} from "@PS/pixi";

export default class Example extends Base {
  createAsset() {
    this.asset = new PIXI.Graphics();
    this.asset.label = "example";
    this.draw();
  }

  prepare() {
    this.draw();
    return super.prepare();
  }

  updateExtraSettings(extraData = {}) {
    this.extraSettings = { ...(this.extraSettings || {}), ...extraData };
    this.draw();
  }

  draw() {
    const {asset} = this;
    if (!asset) return;

    const color = this.extraSettings?.color ?? 0x4f8cff;
    asset.clear();
    asset.circle(0, 0, 64).fill(color);
  }
}
