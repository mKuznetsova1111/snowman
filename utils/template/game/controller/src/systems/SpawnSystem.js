import {System} from "@PS/ecs";
import {Events} from "../../constants/events";
import View from "../components/View";
<% if (engine === "pixi") { %>import {add} from "@PS/pixi";
<% } else { %>import {add} from "@PS/threejs";
<% } %>

export default class SpawnSystem extends System {
  constructor(data) {
    super(data);
    this.factory = data.factory;
    this.eventBus.addEventListener(Events.Spawn.spawn, this.onSpawn.bind(this));
  }

  onSpawn({data = {}} = {}) {
    const {entityType, extraData = {}} = data;
    if (!entityType || !this.factory) return;

    const eExample = this.hub.createEntity(entityType);
    const cView = eExample.get(View);
    const item = this.factory.getItem(entityType, {extraData});
    cView.view = item.asset;
    data.result = cView.view;

    this.addSideEffect({
      entity: eExample,
      effect: add,
      args: [this.hub.<%= engine === "pixi" ? "stage" : "scene" %>, cView.view],
    });
    this.addSideEffect({
      entity: eExample,
      effect: () => () => this.factory.pushItem(item),
    });
  }
}
