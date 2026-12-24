import {ECSPlugin} from "@/utils/ps/ecs/src/performance/ECSPlugin";
import {FactoryPlugin} from "@/utils/ps/scene/src/factory/FactoryPlugin";
import {BasePlugin} from "./BasePlugin";

/**
 * Собирает диагностическую статистику ECS engine и Factory.
 *
 * Engine и Factory регистрируются автоматически через performanceAnalysis.connect.
 * Данные доступны через performanceAnalysis.statistics и выводятся командой
 * performanceAnalysis.logStatistics(). Плагин не влияет на игровой update.
 */
class ContextStatisticsPlugin extends BasePlugin {
  constructor({eventBus}) {
    super({eventBus});
    this.plugins = [new ECSPlugin({eventBus}), new FactoryPlugin({eventBus})];
  }

  connect(type, context) {
    this.plugins.find(plugin => plugin.type === type)?.connect(context);
  }

  get statistics() {
    const statistics = {};
    this.plugins.forEach(plugin => (statistics[plugin.type] = plugin.stats));
    return statistics;
  }
}

export {ContextStatisticsPlugin};
