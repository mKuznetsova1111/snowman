import BaseController from "./base/BaseController";
import {Events} from "../constants/events";

export default class SpawnController extends BaseController {
  cleanUps = [];

  constructor(data) {
    super(data);
    this.factory = data.factory;
    this.onSpawn = this.onSpawn.bind(this);
    this.eventBus.addEventListener(Events.Spawn.spawn, this.onSpawn);
  }

  onSpawn({data = {}} = {}) {
    const {entityType, extraData = {}} = data;
    if (!entityType || !this.factory) return;

    const item = this.factory.getItem(entityType, {extraData});
    if (this.container.addChild) this.container.addChild(item.asset);
    else this.container.add(item.asset);
    data.result = item.asset;
    this.cleanUps.push(() => this.factory.pushItem(item));
  }

  cleanUp() {
    this.cleanUps.splice(0).forEach(cleanUp => cleanUp());
  }

  reset() {
    super.reset();
    this.cleanUp();
  }

  destroy() {
    this.reset();
    this.eventBus.removeEventListener(Events.Spawn.spawn, this.onSpawn);
  }
}
