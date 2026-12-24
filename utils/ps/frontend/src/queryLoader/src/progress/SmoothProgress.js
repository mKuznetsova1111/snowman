import {Progress} from "./Progress";

/**
 * Видимый прогресс с постепенным набором.
 * realProgress может скакать (0 → 0.5 → 1), visible всегда догоняет
 * с ограниченной скоростью: полный путь 0→1 занимает не меньше minDuration.
 */
export class SmoothProgress {
  realProgress = 0;
  visibleProgress = 0;
  queryDone = false;

  constructor({eventBus, name, minDuration = 0.4, onProgress} = {}) {
    this.name = name;
    this.onProgress = onProgress;
    this.minDurationMs = (minDuration ?? 0) * 1000;
    this.lastTickTime = Date.now();
    this.progress = new Progress({eventBus, name});
  }

  get value() {
    return this.progress.value;
  }

  setRealProgress(value) {
    this.realProgress = Math.min(1, Math.max(0, value));
    this.sync();
  }

  markQueryDone() {
    this.realProgress = 1;
    this.queryDone = true;
    this.sync();
  }

  sync() {
    const visible = Math.min(1, Math.max(0, this.advanceVisible()));
    this.notify(visible);
  }

  notify(value) {
    const progress = this.progress.set(value);
    this.onProgress?.(progress, this.name);
  }

  advanceVisible() {
    const now = Date.now();
    const dt = Math.max(0, now - this.lastTickTime);
    this.lastTickTime = now;

    if (!this.minDurationMs) {
      this.visibleProgress = this.realProgress;
      return this.visibleProgress;
    }

    if (this.realProgress <= this.visibleProgress) {
      return this.visibleProgress;
    }

    const maxDelta = dt / this.minDurationMs;
    this.visibleProgress = Math.min(this.realProgress, this.visibleProgress + maxDelta);
    return this.visibleProgress;
  }

  waitForCompletion(queryPromise) {
    return new Promise((resolve, reject) => {
      let settled = false;

      const finish = error => {
        if (settled) return;
        settled = true;

        if (error) {
          reject(error);
          return;
        }

        this.visibleProgress = 1;
        this.notify(1);
        resolve();
      };

      const tick = () => {
        if (settled) return;

        this.sync();

        if (this.queryDone && this.visibleProgress >= 1 - 1e-6) {
          finish();
          return;
        }

        requestAnimationFrame(tick);
      };

      queryPromise.catch(finish);
      requestAnimationFrame(tick);
    });
  }

  destroy() {
    this.progress.destroy();
    this.onProgress = null;
  }
}
