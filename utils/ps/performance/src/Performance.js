import {EventDispatcher} from "@/utils/ps/core/src/events/EventDispatcher";
import {getIsDebug} from "@/utils/ps/core/src/versions/getIsDebug";
import {AdaptiveResolutionPlugin} from "./plugins/AdaptiveResolutionPlugin";
import {ContextStatisticsPlugin} from "./plugins/ContextStatisticsPlugin";
import {FrameStatsPlugin} from "./plugins/FrameStatsPlugin";
import {LongTaskPlugin} from "./plugins/LongTaskPlugin";
import {MemoryPlugin} from "./plugins/MemoryPlugin";
import {MeasurePlugin} from "./plugins/MeasurePlugin";

class Performance {
  static plugins = [
    FrameStatsPlugin,
    AdaptiveResolutionPlugin,
    ContextStatisticsPlugin,
    LongTaskPlugin,
    MemoryPlugin,
    MeasurePlugin,
  ];

  debug = getIsDebug();

  eventBus = new EventDispatcher();

  controllers = new Map();

  constructor() {
    if (!global.window) return;

    this.plugins = Performance.plugins.map(Plugin => new Plugin({eventBus: this.eventBus}));
    this.plugins.forEach(plugin => plugin.init?.(this));

    global.window.__performanceAnalysis = this;
  }

  get statistics() {
    return this.plugins?.reduce((statistics, plugin) => ({...statistics, ...plugin.statistics}), {}) ?? {};
  }

  getPlugin(Plugin) {
    return this.plugins?.find(plugin => plugin instanceof Plugin);
  }

  getPluginByType(type) {
    return this.plugins?.find(plugin => plugin.type === type);
  }

  connect(type, context) {
    this.getPlugin(ContextStatisticsPlugin)?.connect(type, context);
  }

  /**
   * Выполняет callback и в debug-режиме сохраняет его имя, начало и длительность.
   * Поддерживает синхронные и async операции без изменения их результата или ошибки.
   */
  measure(name, callback) {
    return this.getPlugin(MeasurePlugin)?.measure(name, callback) ?? callback();
  }

  /**
   * Возвращает до 100 последних записей указанного плагина.
   * Поддерживаемые типы: measures, longTasks и memory.
   */
  getRecords(type) {
    return this.getPluginByType(type)?.getRecords() ?? [];
  }

  attachController(controller) {
    if (this.controllers.has(controller)) return this.controllers.get(controller);

    const destroyers = this.plugins?.map(plugin => plugin.attachController?.(controller)).filter(Boolean) ?? [];
    const destroy = () => {
      destroyers.forEach(callback => callback());
      this.plugins?.forEach(plugin => plugin.destroyController?.(controller));
      this.controllers.delete(controller);
    };

    this.controllers.set(controller, destroy);
    return destroy;
  }

  onFrame(metrics) {
    this.plugins?.forEach(plugin => plugin.onFrame?.(metrics));
  }

  logStatistics() {
    console.log("%cPerformance statistics", "color:#c00;font:700 22px monospace");
    Object.entries(this.statistics).forEach(([pluginName, contexts]) => {
      console.log(`%c▶ ${pluginName}`, "color:#09f;font:700 18px monospace");
      contexts.forEach(({table, context}) => {
        console.log("%c  context:", "color:#0a0;font:14px monospace", context);
        console.table(table);
      });
    });
  }
}

const performanceAnalysis = new Performance();

export {performanceAnalysis, Performance};
