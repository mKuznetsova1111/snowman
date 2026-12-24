import {normalizePivot, getScale} from "../../layout/fixedFieldLayout";

export class FixedFieldLayout {
  static Events = {
    resize: "fixed-field-layout:resize",
  };

  constructor(controller) {
    this.controller = controller;
    this.resize = controller.onResize;
    controller.onResize = this.onResize.bind(this);
  }

  onResize(size) {
    this.resize(size);

    const {storage, _size: viewport} = this.controller;
    const layout = this.getLayout({viewport, settings: storage.baseSceneSettings?.layout});
    if (!layout) return;

    this.applyLayout(layout);
    this.controller.eventBus.dispatchEvent({type: FixedFieldLayout.Events.resize, data: {...viewport, layout}});
  }

  getLayout({viewport, settings}) {
    const {width, height} = viewport || {};
    const {mode = "contain", scene = {}, game = {}} = settings || {};
    const {width: sceneWidth, height: sceneHeight} = scene;

    if (!width || !height || !sceneWidth || !sceneHeight) return null;

    const pivot = normalizePivot(scene.pivot);
    const scale = getScale({mode, width, height, sceneWidth, sceneHeight});
    const offset = {
      x: game.offset?.x ?? 0,
      y: game.offset?.y ?? 0,
    };
    // pivot 0 → (0,0); pivot 0.5 → center viewport; + game.offset px
    const position = {
      x: width * pivot.x + offset.x,
      y: height * pivot.y + offset.y,
    };

    return {
      scale,
      scene: {
        size: {width: sceneWidth, height: sceneHeight},
        position,
        pivot,
      },
      game: {
        size: {width: game.width ?? sceneWidth, height: game.height ?? sceneHeight},
        position: offset,
      },
    };
  }

  applyLayout() {}
}
