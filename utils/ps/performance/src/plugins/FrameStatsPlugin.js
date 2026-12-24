import Stats from "../stats-global";
import {BasePlugin} from "./BasePlugin";

/**
 * Измеряет частоту и длительность игровых кадров.
 *
 * Автоматически подписывается на hooks before-update и after-update каждого контроллера.
 * Передаёт FPS, интервал между кадрами и время update в остальные плагины через Performance.
 * В development-режиме с параметром URL ?debug отображает панель stats.js.
 * Диагностические записи других плагинов создаются только в этом режиме.
 * В игровом контроллере вручную ничего вызывать не нужно.
 */
class FrameStatsPlugin extends BasePlugin {
  init(performance) {
    this.performance = performance;
    this.setVisible(performance.debug);
  }

  setVisible(visible) {
    if (!visible) {
      this.stats?.domElement.remove();
      this.stats = null;
      return;
    }
    if (this.stats) return;

    const stats = (this.stats = new Stats());
    stats.showPanel(0);
    stats.domElement.style.position = "absolute";
    stats.domElement.style.top = "0px";
    document.body.appendChild(stats.domElement);
  }

  attachController(controller) {
    let lastFrameAt = 0;
    let startedAt = 0;

    const beforeUpdate = () => {
      startedAt = performance.now();
      this.stats?.begin();
    };

    const afterUpdate = () => {
      this.stats?.end();

      const delta = (startedAt - lastFrameAt) / 1000;
      lastFrameAt = startedAt;
      if (Number.isFinite(delta) && delta > 0) {
        this.performance.onFrame({controller, delta, fps: 1 / delta, updateDuration: performance.now() - startedAt});
      }
    };

    const removeBeforeUpdate = controller.addHook("before-update", beforeUpdate);
    const removeAfterUpdate = controller.addHook("after-update", afterUpdate);

    return () => {
      removeBeforeUpdate();
      removeAfterUpdate();
    };
  }
}

export {FrameStatsPlugin};
