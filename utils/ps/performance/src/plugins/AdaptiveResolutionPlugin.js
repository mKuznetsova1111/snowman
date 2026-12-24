import {BasePlugin} from "./BasePlugin";

/**
 * Управляет resolution renderer по среднему FPS из FrameStatsPlugin.
 *
 * Использует настройку baseSceneSettings.performance.adaptiveResolution.
 * Для Pixi меняет renderer.resolution, для Three.js - renderer pixel ratio.
 * При низком FPS вызывает reduceResolution, при высоком - increaseResolution.
 * После снижения отправляет в eventBus игры событие performance:decreaseStep с номером шага.
 * Работает в production, если adaptiveResolution.enabled установлен в true.
 */
class AdaptiveResolutionPlugin extends BasePlugin {
  contexts = new Map();

  onFrame({controller, delta, fps}) {
    const settings = this.getSettings(controller);
    if (!settings?.enabled || delta > settings.sampleDuration) return;

    const context = this.contexts.get(controller) ?? {
      sampleElapsed: 0,
      fpsSum: 0,
      maxResolution: null,
      step: 0,
    };
    this.contexts.set(controller, context);

    context.sampleElapsed += delta;
    context.fpsSum += fps * delta;
    if (context.sampleElapsed < settings.sampleDuration) return;

    const averageFps = context.fpsSum / context.sampleElapsed;
    context.sampleElapsed = 0;
    context.fpsSum = 0;

    if (averageFps < settings.lowFpsThreshold) this.reduceResolution(controller, context, settings, averageFps);
    else if (averageFps >= settings.highFpsThreshold)
      this.increaseResolution(controller, context, settings, averageFps);
  }

  destroyController(controller) {
    this.contexts.delete(controller);
  }

  getSettings(controller) {
    const {baseSceneSettings, mainSceneSettings} = controller.storage ?? {};
    return baseSceneSettings?.performance?.adaptiveResolution ?? mainSceneSettings?.performance?.adaptiveResolution;
  }

  reduceResolution(controller, context, {minResolution, resolutionStep}, averageFps) {
    const adapter = this.getResolutionAdapter(controller);
    if (!adapter) return;

    const previousResolution = adapter.getResolution();
    if (!Number.isFinite(previousResolution)) return;

    context.maxResolution ??= previousResolution;
    const nextResolution = Math.max(minResolution, previousResolution - resolutionStep);
    if (nextResolution >= previousResolution) return;

    this.setResolution(controller, context, adapter, previousResolution, nextResolution, averageFps, true);
  }

  increaseResolution(controller, context, {resolutionStep}, averageFps) {
    const adapter = this.getResolutionAdapter(controller);
    if (!adapter || !Number.isFinite(context.maxResolution)) return;

    const previousResolution = adapter.getResolution();
    if (!Number.isFinite(previousResolution)) return;

    const nextResolution = Math.min(context.maxResolution, previousResolution + resolutionStep);
    if (nextResolution <= previousResolution) return;

    this.setResolution(controller, context, adapter, previousResolution, nextResolution, averageFps, false);
  }

  setResolution(controller, context, adapter, previousResolution, nextResolution, averageFps, isDecrease) {
    adapter.setResolution(nextResolution);
    context.step = Math.max(0, context.step + (isDecrease ? 1 : -1));

    console.log("performance:resolution-changed", {averageFps, previousResolution, nextResolution});

    controller.eventBus?.dispatchEvent({
      type: "performance:resolution-changed",
      data: {averageFps, previousResolution, nextResolution},
    });
    if (isDecrease) controller.eventBus?.dispatchEvent({type: "performance:decreaseStep", data: {step: context.step}});
  }

  getResolutionAdapter(controller) {
    const pixiRenderer = controller.app?.renderer;
    if (pixiRenderer) {
      return {
        getResolution: () => pixiRenderer.resolution,
        setResolution: resolution => {
          pixiRenderer.resolution = resolution;
          pixiRenderer.resize(pixiRenderer.screen.width, pixiRenderer.screen.height);
        },
      };
    }

    const renderer = controller.renderer;
    if (!renderer?.setPixelRatio) return null;

    return {
      getResolution: () => renderer.getPixelRatio?.() ?? window.devicePixelRatio,
      setResolution: resolution => {
        renderer.setPixelRatio(resolution);
        renderer.setSize(controller._size.width || window.innerWidth, controller._size.height || window.innerHeight);
      },
    };
  }
}

export {AdaptiveResolutionPlugin};
