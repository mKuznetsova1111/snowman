import {FixedFieldLayout} from "./FixedFieldLayout";

export class PixiFixedLayout extends FixedFieldLayout {
  applyLayout({scale, scene, game}) {
    const {stage} = this.controller;
    stage.scale.set(scale.x, scale.y);
    stage.position.set(scene.position.x, scene.position.y);
  }
}
