import {Label} from "../Label";
import {Ticker} from "pixi.js";

/**
 * Label для типового запуска Spine animation по имени.
 */
class SpineLabel extends Label {
  /**
   * Создаёт Spine label с props по умолчанию.
   */
  constructor({props = {}} = {}) {
    super({props});
  }

  /**
   * Подготавливает config для Spine запуска.
   */
  build({
    spine,
    name,
    animationName = name,
    settings = {},
    duration,
    progress = 1,
    timeScale = settings.timeScale ?? 1,
    mixDuration = settings.mixDuration ?? 0.3,
    trackIndex = settings.trackIndex ?? 0,
    loop = settings.loop ?? false,
  }) {
    const state = spine?.state;
    const animation = this.getAnimation(spine, animationName);

    return {
      spine,
      state,
      animationName,
      animation,
      timeScale,
      mixDuration,
      trackIndex,
      loop,
      duration,
      progress,
      isValid: !!state && !!spine && !spine.destroyed && !!animation,
      done: false,
    };
  }

  /**
   * Считает длительность с учетом progress и timeScale.
   */
  getDuration({native}) {
    const sourceDuration = Number.isFinite(native.duration) ? native.duration : (native.animation?.duration ?? 0);
    const progress = Number.isFinite(Number(native.progress)) ? Math.max(0, Math.min(1, Number(native.progress))) : 1;
    const timeScale = Math.abs(Number(native.timeScale));
    const scaledDuration = sourceDuration * progress;

    return timeScale > 0 ? scaledDuration / timeScale : scaledDuration;
  }

  /**
   * Запускает Spine анимацию и завершает clip по progress или complete.
   */
  start({native, onComplete}) {
    if (!native.isValid) {
      onComplete?.();
      return null;
    }

    const finish = () => {
      if (native.done) return;

      native.done = true;
      this.cleanup(native);
      onComplete?.();
    };

    const cancel = () => finish();
    const listener = {
      complete: trackEntry => {
        if (trackEntry.animation?.name === native.animationName) finish();
      },
      interrupt: cancel,
    };

    try {
      const entry = native.state.setAnimation(native.trackIndex, native.animationName, native.loop);
      entry.timeScale = native.timeScale;
      entry.mixDuration = native.mixDuration;

      native.entry = entry;
      native.listener = listener;
      native.cancel = cancel;

      native.state.addListener(listener);
      native.spine.once?.("removed", cancel);
      native.spine.once?.("destroyed", cancel);
      this.resolveOnProgress(native, finish);

      return entry;
    } catch (error) {
      cancel();
      return null;
    }
  }

  /**
   * Снимает listener-ы и ticker callback для Spine клипа.
   */
  cleanup(native) {
    if (native.onTick) Ticker.shared.remove(native.onTick);
    native.state?.removeListener?.(native.listener);
    native.spine?.off?.("removed", native.cancel);
    native.spine?.off?.("destroyed", native.cancel);
    native.onTick = null;
    native.listener = null;
    native.cancel = null;
  }

  /**
   * Завершает клип на заданной доле прогресса animation.
   */
  resolveOnProgress(native, finish) {
    const progress = Number(native.progress);
    if (!Number.isFinite(progress)) return;
    if (progress <= 0) {
      finish();
      return;
    }
    if (progress >= 1) return;

    const duration = native.entry.animationEnd - native.entry.animationStart;
    const targetTime = duration * progress;

    native.onTick = () => {
      if (native.done) return;

      if (native.entry.trackTime >= targetTime) finish();
    };

    Ticker.shared.add(native.onTick);
  }

  /**
   * Останавливает Spine клип и очищает track.
   */
  stop({native}) {
    this.cleanup(native);

    if (!native.spine?.state) return;

    if (native.spine.state.setEmptyAnimation) {
      native.spine.state.setEmptyAnimation(native.trackIndex, 0);
    } else {
      native.spine.state.clearTrack?.(native.trackIndex);
    }
    native.entry = null;
    native.listener = null;
  }

  /**
   * Находит Spine анимацию по имени.
   */
  getAnimation(spine, animationName) {
    if (!spine?.skeleton?.data || !animationName) return null;

    return spine.skeleton.data.animations.find(animation => animation.name === animationName) ?? null;
  }
}

export {SpineLabel};
