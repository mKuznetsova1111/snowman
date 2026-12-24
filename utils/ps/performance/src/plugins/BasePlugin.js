/**
 * Базовый контракт плагина Performance.
 *
 * Плагины создаются в Performance автоматически и не подключаются из игры вручную.
 * Используйте lifecycle-методы только для нужной плагину задачи: инициализации,
 * подписки на update контроллера, обработки метрик кадра и очистки ресурсов.
 */
class BasePlugin {
  constructor({eventBus} = {}) {
    this.eventBus = eventBus;
  }

  /** Вызывается один раз после создания Performance. */
  init(performance) {
    this.performance = performance;
  }

  /** Подключает плагин к контроллеру и может вернуть функцию очистки. */
  attachController(controller) {}

  /** Получает метрики каждого игрового кадра от FrameStatsPlugin. */
  onFrame(metrics) {}

  /** Очищает данные, связанные с уничтоженным контроллером. */
  destroyController(controller) {}

  /** Принимает ECS и Factory контексты для диагностической статистики. */
  connect(type, context) {}

  /** Возвращает данные для performanceAnalysis.statistics. */
  get statistics() {
    return {};
  }

  /** Возвращает историю измерений плагина. */
  getRecords() {
    return [];
  }
}

export {BasePlugin};
