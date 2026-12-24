import {wait} from "../../../../frontend";

export class StateTransitions {
  constructor(controller) {
    if (!controller.winningSelect)
      controller.winningSelect = () => wait(controller.storage.baseSceneSettings?.transitions?.winDelay);

    if (!controller.losingSelect)
      controller.losingSelect = () => wait(controller.storage.baseSceneSettings?.transitions?.loseDelay);

    if (!controller.resetSelect) controller.resetSelect = () => controller.reset?.();
  }
}
