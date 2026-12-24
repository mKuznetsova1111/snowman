import {Events} from "../../constants/events";

export default class GameController {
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

  update(delta) {}

  reset() {}

  win() {
    this.eventBus.dispatchEvent({type: Events.Game.win});
  }

  lose() {
    this.eventBus.dispatchEvent({type: Events.Game.lose});
  }
}
