import {BasePlugin} from "./BasePlugin";

/**
 * Отслеживает длительные задачи главного потока через PerformanceObserver.
 *
 * Показывает количество задач дольше 50 мс, их суммарную и максимальную длительность.
 * Помогает находить зависания от тяжёлой игровой логики, парсинга ассетов или работы DOM.
 * Метрики доступны через performanceAnalysis.statistics. В неподдерживаемых браузерах
 * плагин не собирает данные. Записи создаются только в development-режиме с параметром URL ?debug.
 */
class LongTaskPlugin extends BasePlugin {
  type = "longTasks";

  count = 0;

  totalDuration = 0;

  maxDuration = 0;

  maxRecords = 100;

  records = [];

  init(performance) {
    super.init(performance);
    if (
      !performance.debug ||
      typeof PerformanceObserver === "undefined" ||
      !PerformanceObserver.supportedEntryTypes?.includes("longtask")
    )
      return;

    this.observer = new PerformanceObserver(list => {
      list.getEntries().forEach(({startTime, duration, attribution = []}) => {
        this.count++;
        this.totalDuration += duration;
        this.maxDuration = Math.max(this.maxDuration, duration);
        this.records.push({
          startedAt: startTime,
          duration,
          attribution: attribution.map(({name, containerType, containerSrc, containerId}) => ({
            name,
            containerType,
            containerSrc,
            containerId,
          })),
        });
        if (this.records.length > this.maxRecords) this.records.shift();
      });
    });
    this.observer.observe({type: "longtask", buffered: true});
  }

  get statistics() {
    return {
      [this.type]: [
        {
          table: {
            count: this.count,
            totalDuration: this.totalDuration,
            maxDuration: this.maxDuration,
          },
          context: this,
        },
      ],
    };
  }

  getRecords() {
    return [...this.records];
  }
}

export {LongTaskPlugin};
