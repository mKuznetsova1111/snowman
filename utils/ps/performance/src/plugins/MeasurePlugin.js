import {BasePlugin} from "./BasePlugin";

/**
 * Записывает длительность именованных синхронных и асинхронных операций.
 *
 * Используйте через performanceAnalysis.measure("имя", callback). История помогает
 * сопоставить Long Task с конкретной операцией игры.
 * Записи создаются только в development-режиме с параметром URL ?debug.
 *
 * @example
 * performanceAnalysis.measure("game:add-example", () => this.addExample());
 */
class MeasurePlugin extends BasePlugin {
  type = "measures";

  maxRecords = 100;

  records = [];

  measure(name, callback) {
    if (!this.performance?.debug) return callback();

    const startedAt = performance.now();
    const complete = () => {
      this.records.push({name, startedAt, duration: performance.now() - startedAt});
      if (this.records.length > this.maxRecords) this.records.shift();
    };

    try {
      const result = callback();
      if (!result?.then) {
        complete();
        return result;
      }

      return result.then(
        value => {
          complete();
          return value;
        },
        error => {
          complete();
          throw error;
        },
      );
    } catch (error) {
      complete();
      throw error;
    }
  }

  get statistics() {
    const latest = this.records[this.records.length - 1];
    return {
      [this.type]: latest ? [{table: latest, context: this}] : [],
    };
  }

  getRecords() {
    return [...this.records];
  }
}

export {MeasurePlugin};
