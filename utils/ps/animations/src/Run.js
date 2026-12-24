import {v4 as uuidv4} from "uuid";
import {AnimationController} from "./AnimationController";

/**
 * Один конкретный запуск AnimationController sequence.
 */
class Run {
  /**
   * Создаёт run для уже compiled timeline.
   */
  constructor({animation, timeline = [], onComplete = null, onUpdate = null}) {
    this.animation = animation;
    this.animationId = animation.id;

    this.runId = uuidv4();
    this.timeline = timeline;

    this.pendingStepIds = new Set(timeline.map(item => item.stepId));
    this.startedStepIds = new Set();
    this.timers = [];
    this.onUpdate = onUpdate;
    this.onComplete = onComplete;

    this.promise = new Promise((resolve, reject) => {
      this.resolve = resolve;
      this.reject = reject;
    });
    this.promise.catch(() => {});
  }

  /**
   * Полная длительность run по compiled timeline.
   */
  get duration() {
    return this.timeline.reduce((maxDuration, item) => Math.max(maxDuration, item.end), 0);
  }

  /**
   * Публичный объект запуска, который возвращает AnimationController.play().
   */
  getResult() {
    return {
      animationId: this.animationId,
      runId: this.runId,
      timeline: this.timeline,
      duration: this.duration,
      promise: this.promise,
      stop: () => this.stop(),
    };
  }

  /**
   * Планирует старт всех timeline items через timers.
   */
  start() {
    this.startedAt = performance.now();
    this.lastTickAt = this.startedAt;

    this.timeline.forEach(item => {
      const timeout = Math.max(0, item.start ?? 0) * 1000;
      const timer = setTimeout(() => {
        if (!this.animation.hasRun(this.runId)) return;
        this.startItem(item);
      }, timeout);

      this.timers.push(timer);
    });

    if (this.timeline.length) {
      this.startTicking();
      return this;
    }
    if (!this.timeline.length) this.complete();

    return this;
  }

  startTicking() {
    const tick = now => {
      if (!this.animation.hasRun(this.runId)) return;

      const totalElapsed = (now - this.startedAt) / 1000;
      const delta = (now - this.lastTickAt) / 1000;
      this.lastTickAt = now;

      this.emitUpdate({delta, elapsed: totalElapsed});

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  emitUpdate({item, elapsed = null, progress = null, delta = null, ...rest} = {}) {
    if (!this.onUpdate) return;

    const now = performance.now();
    const totalElapsed = (now - this.startedAt) / 1000;
    const duration = this.duration;

    const payload = {
      animation: this.animation,
      animationId: this.animationId,
      runId: this.runId,
      item,
      stepId: item?.stepId ?? null,
      delta,
      elapsed: elapsed ?? totalElapsed,
      totalElapsed,
      duration,
      progress: progress ?? (duration ? totalElapsed / duration : 1),
      ...rest,
    };

    try {
      this.onUpdate(payload);
    } catch (error) {
      this.fail({item, error});
    }
  }

  /**
   * Запускает один timeline item и ставит safety completion timer.
   */
  startItem(item) {
    try {
      let completed = false;
      const complete = () => {
        if (completed) return;

        completed = true;
        this.animation.completeClip({runId: this.runId, item});
      };

      this.startedStepIds.add(item.stepId);
      item.clip.start(complete);

      if (Number.isFinite(item.duration)) {
        const safetyTimer = setTimeout(complete, Math.max(0, item.duration) * 1000 + 100);
        this.timers.push(safetyTimer);
      }
    } catch (error) {
      this.fail({item, error});
    }
  }

  /**
   * Завершает один step после clipComplete event.
   */
  completeStep(stepId) {
    if (!this.pendingStepIds.delete(stepId)) return;

    const item = this.timeline.find(item => item.stepId === stepId);
    if (!item) {
      if (!this.pendingStepIds.size) this.complete();
      return;
    }

    try {
      item.onComplete?.({animation: this.animation, runId: this.runId, item, props: item.props});
    } catch (error) {
      this.fail({item, error});
      return;
    }

    if (!this.pendingStepIds.size) this.complete();
  }

  /**
   * Завершает весь run успешно, отправляет event и resolve promise.
   */
  complete() {
    if (!this.animation.hasRun(this.runId)) return;

    this.clearTimers();
    this.animation.removeRun(this.runId);

    try {
      const result = {animation: this.animation, runId: this.runId, timeline: this.timeline};
      this.onComplete?.(result);
      this.animation.sendEvent(AnimationController.EVENTS.complete, {
        runId: this.runId,
        timeline: this.timeline,
      });
      this.resolve(result);
    } catch (error) {
      this.reject(error);
      this.animation.sendError({runId: this.runId, error});
    }
  }

  /**
   * Отменяет run, останавливает clips и reject promise.
   */
  stop() {
    if (!this.animation.hasRun(this.runId)) return;

    this.clearTimers();
    this.stopItems();
    this.animation.removeRun(this.runId);
    this.animation.sendEvent(AnimationController.EVENTS.cancel, {
      runId: this.runId,
      timeline: this.timeline,
    });
    this.promise.catch(() => {});
    this.reject(new Error(`Animation run "${this.runId}" was cancelled`));
  }

  /**
   * Завершает run ошибкой.
   */
  fail({item = null, error}) {
    if (!this.animation.hasRun(this.runId)) return;

    this.clearTimers();
    this.stopItems();
    this.animation.removeRun(this.runId);
    this.animation.sendError({runId: this.runId, item, error});
    this.reject(error);
    this.animation.sendEvent(AnimationController.EVENTS.cancel, {
      runId: this.runId,
      timeline: this.timeline,
    });
  }

  /**
   * Очищает timers, которые запускали или страховали clips.
   */
  clearTimers() {
    this.timers.forEach(clearTimeout);
    this.timers.length = 0;
    this.clearTicking();
  }

  clearTicking() {
    if (this.rafId != null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /**
   * Останавливает все скомпилированные clips, включая ещё не запущенные.
   */
  stopItems() {
    this.timeline.forEach(item => item.clip.stop?.());
  }
}

export {Run};
