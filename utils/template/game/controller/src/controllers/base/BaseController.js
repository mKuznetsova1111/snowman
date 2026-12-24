export default class BaseController {
  constructor({eventBus, storage, root, container, app, stage, canvas, scene, cameras}) {
    this.eventBus = eventBus;
    this.storage = storage;
    this.root = root;
    this.container = container;
    this.app = app;
    this.stage = stage;
    this.canvas = canvas;
    this.scene = scene;
    this.cameras = cameras;
  }

  init() {}

  onLevelSelect() {}

  update() {}

  reset() {}
}
