import {OrbitControls} from "three/examples/jsm/controls/OrbitControls";

class OrbitControlsDebug {
  constructor(controller) {
    this.controller = controller;

    controller.addHook("update", () => {
      if (controller.isOrbitControlsEnabled) controller.orbitControls?.update();
    });
    controller.addHook("destroy", () => {
      controller.orbitControls?.removeEventListener("change", this.onChange);
      controller.orbitControls?.dispose();
      delete window.turnOnOrbits;
    });

    window.turnOnOrbits = isEnabled => this.toggle(isEnabled);
  }

  toggle(isEnabled) {
    const {controller} = this;

    if (isEnabled && !controller.orbitControls) {
      controller.orbitControls = new OrbitControls(controller.currentCamera, controller.renderer.domElement);
      controller.orbitControls.enableDamping = true;
      controller.orbitControls.addEventListener("change", this.onChange);
      const target = controller.orbitControlsTarget;
      controller.orbitControls.target.set(target?.x ?? 0, target?.y ?? 0, target?.z ?? 0);
    }

    controller.isOrbitControlsEnabled = isEnabled;
    if (!controller.orbitControls) return;

    controller.orbitControls.enabled = isEnabled;
    controller.orbitControls.update();
  }

  onChange = () => {
    const {controller} = this;
    controller.onOrbitControlsChange?.({camera: controller.currentCamera, target: controller.orbitControls?.target});
  };
}

export {OrbitControlsDebug};
