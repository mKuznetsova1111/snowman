import {QueryEvents} from "../../constants/events";

/**
 * Пул прогрессов по ключу load-сеанса.
 */
export class ProgressPool {
  progress = new Map();
  listeners = new Map();

  constructor({eventBus} = {}) {
    this.eventBus = eventBus;
    this.onProgress = this.onProgress.bind(this);

    this.eventBus?.addEventListener(QueryEvents.PROGRESS, this.onProgress);
  }

  onProgress({data} = {}) {
    const {name, progress} = data ?? {};
    if (name == null) return;

    this.progress.set(name, progress);
    this.listeners.get(name)?.forEach(listener => listener(progress));
  }

  getProgress(key) {
    return this.progress.get(key) ?? 0;
  }

  setProgress(key, value) {
    this.progress.set(key, value);
    this.listeners.get(key)?.forEach(listener => listener(value));
  }

  subscribe(key, listener) {
    if (!this.listeners.has(key)) this.listeners.set(key, new Set());

    const listeners = this.listeners.get(key);
    listeners.add(listener);
    listener(this.getProgress(key));

    return () => listeners.delete(listener);
  }

  destroy() {
    this.eventBus?.removeEventListener(QueryEvents.PROGRESS, this.onProgress);
    this.eventBus = null;
    this.progress.clear();
    this.listeners.clear();
  }
}
