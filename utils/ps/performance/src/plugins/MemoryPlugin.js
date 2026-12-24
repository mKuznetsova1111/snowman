import {BasePlugin} from "./BasePlugin";

/**
 * Периодически сохраняет heap-метрики Chromium.
 *
 * Раз в секунду обновляет usedJSHeapSize, totalJSHeapSize и jsHeapSizeLimit.
 * Используйте метрики для поиска постоянного роста памяти во время долгой игры.
 * Данные доступны через performanceAnalysis.statistics. В браузерах без
 * performance.memory плагин не собирает данные. Записи создаются только в development-режиме с параметром URL ?debug.
 */
class MemoryPlugin extends BasePlugin {
  type = "memory";

  sampleInterval = 1000;

  lastSampleAt = 0;

  memory;

  maxRecords = 100;

  records = [];

  onFrame() {
    if (!this.performance?.debug) return;

    const now = performance.now();
    if (now - this.lastSampleAt < this.sampleInterval) return;

    this.lastSampleAt = now;
    const memory = performance.memory;
    if (!memory) return;

    this.memory = {
      timestamp: now,
      usedJSHeapSize: memory.usedJSHeapSize,
      totalJSHeapSize: memory.totalJSHeapSize,
      jsHeapSizeLimit: memory.jsHeapSizeLimit,
    };
    this.records.push(this.memory);
    if (this.records.length > this.maxRecords) this.records.shift();
  }

  get statistics() {
    return {
      [this.type]: this.memory ? [{table: this.memory, context: this}] : [],
    };
  }

  getRecords() {
    return [...this.records];
  }
}

export {MemoryPlugin};
