/**
 * Базовый label: описывает один тип анимации и превращает props в clip.
 */
class Label {
  /**
   * Создаёт label с props по умолчанию.
   */
  constructor({props = {}} = {}) {
    this.props = props;
  }

  /**
   * Объединяет props label instance и props конкретного step.
   */
  resolveProps(props = {}) {
    return {
      ...this.props,
      ...props,
    };
  }

  /**
   * Подготавливает props перед build.
   */
  prepare(props) {
    return props;
  }

  /**
   * Создаёт clip, который Run сможет стартовать и остановить единообразно.
   */
  create(callProps = {}, context = {}, labelId = null) {
    const props = this.prepare(this.resolveProps(callProps), context);

    const native = this.build(props, context);

    return {
      labelId,
      props,
      native,
      duration: this.getDuration({native, props}),
      start: onComplete => this.start({native, props, context, onComplete}),
      stop: () => this.stop({native, props, context}),
    };
  }

  /**
   * Создаёт анимацию; должен быть переопределён наследником.
   */
  build(props, context) {}

  /**
   * Возвращает длительность clip в секундах.
   */
  getDuration() {
    return 0;
  }

  /**
   * Запускает анимацию и вызывает onComplete после завершения.
   */
  start() {}

  /**
   * Останавливает анимацию, если она уже была запущена.
   */
  stop() {}
}

export {Label};
