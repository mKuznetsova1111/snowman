import {Base} from "@PS/threejs";

export default class Example extends Base {
  createAsset() {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshBasicMaterial({color: 0x4f8cff});
    this.asset = new THREE.Mesh(geometry, material);
    this.asset.label = "example";
    this.asset.position.set(0, 0, 0);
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
    if (!this.asset) return;
    const color = this.extraSettings?.color ?? 0x4f8cff;
    this.asset.material.color.set(color);
  }
}
