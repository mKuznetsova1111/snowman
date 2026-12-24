<% if (engine === "pixi") { %>import {PixiWrapper} from "@PS/pixi";
import {data} from "./data/Data";
import Controller from "./Controller";
import GameStats from "./data/GameStats";

export default class Wrapper extends PixiWrapper {
  storage = data;

  static get instance() {
    if (!this._instance) this._instance = new Wrapper();
    return this._instance;
  }

  static _instance = null;

  initController() {
    const {eventBus, storage} = this;
    storage.gameStats ??= new GameStats({eventBus});
    return new Controller({eventBus, storage, applicationSettings: {}});
  }
}
<% } else { %>import {ThreeWrapper} from "@PS/threejs";
import {data} from "./data/Data";
import Controller from "./Controller";
import GameStats from "./data/GameStats";

export default class Wrapper extends ThreeWrapper {
  storage = data;

  static get instance() {
    if (!this._instance) this._instance = new Wrapper();
    return this._instance;
  }

  static _instance = null;

  initController() {
    const {eventBus, storage} = this;
    storage.gameStats ??= new GameStats({eventBus});
    return new Controller({eventBus, storage});
  }
}
<% } %>
