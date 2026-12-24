import {Collection, Entity} from "@PS/ecs";

export class Hub {
  constructor(controller) {
    this.controller = controller;
    this.eventBus = controller.eventBus;
    this.storage = controller.storage;
    this.engine = controller.engine;
    this.app = controller.app;
    this.canvas = controller.canvas;
    this.stage = controller.stage;
    this.scene = controller.currentScene;
  }

  get state() {
    return this.controller.state;
  }

  isUpdateAvailable() {
    return true;
  }

  getEntity(type) {
    return this.getCollection(type)[0];
  }

  getCollection(type) {
    return [...(this.engine?.getEntitiesByType(type)?.list || [])];
  }

  createEntity(type, props = {}) {
    const extendedProps = {...props, eventBus: this.eventBus, storage: this.storage, type, group: type};
    const eEntity = new Entity(extendedProps);

    eEntity.settings = {
      ...(props.settings || {}),
      item: props.item,
    };

    extendedProps.beforeInit?.(eEntity);
    eEntity.init(extendedProps);

    return eEntity;
  }

  destroyEntity(eEntity) {
    if (!eEntity) return;

    const cEffects = eEntity.getList(Collection).find(({group}) => group === "side-effects");
    cEffects?.list.forEach(({cleanFunction}) => cleanFunction?.());
    if (cEffects) cEffects.list.length = 0;

    eEntity.destroy();
  }

  destroyEntities(types) {
    types.forEach(type => this.getCollection(type).forEach(eEntity => this.destroyEntity(eEntity)));
  }
}
