import {AnimationController} from "./AnimationController";

class AnimationContext {
  constructor({namespace = null} = {}) {
    this.namespace = namespace;
    this.controllers = new Set();
  }

  add(options = {}) {
    const controller = new AnimationController({
      ...options,
      namespace: this.namespace,
      context: this,
    });

    this.controllers.add(controller);
    return controller;
  }

  remove(controller) {
    this.controllers.delete(controller);
  }

  reset() {
    [...this.controllers].forEach(controller => controller.destroy());
  }
}

export {AnimationContext};
