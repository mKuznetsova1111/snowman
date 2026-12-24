import {baseProducer} from "@PS/core";
import {v4 as uuidv4} from "uuid";
import {Sequence} from "./Sequence";
import {Run} from "./Run";

/**
 * Animation pipeline: хранит labels, sequence и активные runs,
 * а также прокидывает lifecycle events через baseProducer.
 */
class AnimationController {
  static TOPIC = "animation";

  static EVENTS = {
    clipComplete: "clipComplete",
    complete: "complete",
    cancel: "cancel",
    error: "error",
  };

  /**
   * Создаёт controller и подписывает его на lifecycle events.
   */
  constructor({id = null, namespace = null, context = null} = {}) {
    this.id = id;
    this.namespace = namespace;
    this.context = context;
    this.instanceId = uuidv4();
    this.destroyed = false;

    this.labels = new Map();
    this.runs = new Map();
    this.sequence = new Sequence();

    this.producer = baseProducer;
    this.consumer = this.producer.getConsumer();

    this.createEvent(AnimationController.EVENTS.clipComplete, this.onClipComplete);
    this.createEvent(AnimationController.EVENTS.complete, this.resolveEvent);
    this.createEvent(AnimationController.EVENTS.cancel, this.resolveEvent);
    this.createEvent(AnimationController.EVENTS.error, this.resolveEvent);
  }

  /**
   * Подписывает controller на событие animation topic.
   */
  createEvent(type, callback) {
    this.consumer.on(`${AnimationController.TOPIC}:${type}:created`, callback, this);
  }

  /**
   * Регистрирует label под именем, которое потом используется в sequence через to().
   */
  register(name, label, props = {}) {
    this.labels.set(name, {
      label,
      props,
    });

    return this;
  }

  /**
   * Добавляет step в sequence.
   */
  to(name, propsOrPosition = {}, position) {
    this.sequence.to(name, propsOrPosition, position);
    return this;
  }

  /**
   * Компилирует sequence в timeline items без запуска анимации.
   */
  compile(context = {}) {
    return this.sequence.compile(this.labels, context);
  }

  /**
   * Создаёт и запускает новый Run.
   */
  play({onComplete, onUpdate, ...context} = {}) {
    if (this.destroyed) return this.createFailedResult(new Error("AnimationController is destroyed"));

    let timeline;
    try {
      timeline = this.compile(context);
    } catch (error) {
      return this.createFailedResult(error);
    }

    const run = new Run({
      animation: this,
      timeline,
      onComplete,
      onUpdate,
    });

    this.runs.set(run.runId, run);
    run.start();
    return run.getResult();
  }

  /**
   * Возвращает failed run результат, если ошибка произошла до создания Run.
   */
  createFailedResult(error) {
    const runId = uuidv4();
    const promise = Promise.reject(error);
    promise.catch(() => {});

    this.sendError({runId, error});

    return {
      animationId: this.id,
      runId,
      timeline: [],
      duration: 0,
      promise,
      stop: () => {},
    };
  }

  /**
   * Публикует событие завершения одного timeline item.
   */
  completeClip({runId, item}) {
    this.producer.send({
      topic: AnimationController.TOPIC,
      type: AnimationController.EVENTS.clipComplete,
      data: {
        animationId: this.id,
        instanceId: this.instanceId,
        namespace: this.namespace,
        runId,
        stepId: item.stepId,
        item,
      },
    });
  }

  /**
   * Обрабатывает clipComplete event и делегирует завершение step в соответствующий Run.
   */
  onClipComplete(event) {
    const {animationId, instanceId, runId, stepId} = event.data ?? {};
    if (animationId !== this.id || instanceId !== this.instanceId) return;

    event.resolve();

    const run = this.runs.get(runId);
    run?.completeStep(stepId);
  }

  /**
   * Останавливает конкретный active run.
   */
  stop(runId) {
    this.runs.get(runId)?.stop();
  }

  /**
   * Проверяет, активен ли run.
   */
  hasRun(runId) {
    return this.runs.has(runId);
  }

  /**
   * Удаляет run из active registry.
   */
  removeRun(runId) {
    this.runs.delete(runId);
  }

  /**
   * Публикует animation:error event.
   */
  sendError({runId, item = null, error}) {
    this.sendEvent(AnimationController.EVENTS.error, {
      runId,
      item,
      error,
    });
  }

  /**
   * Публикует event в animation topic с привязкой к animationId и instanceId.
   */
  sendEvent(type, data) {
    this.producer.send({
      topic: AnimationController.TOPIC,
      type,
      data: {animationId: this.id, instanceId: this.instanceId, namespace: this.namespace, ...data},
    });
  }

  /**
   * Закрывает producer event, если он принадлежит этому controller instance.
   */
  resolveEvent(event) {
    const {animationId, instanceId} = event.data ?? {};
    if (animationId === this.id && instanceId === this.instanceId) event.resolve();
  }

  /**
   * Останавливает active runs и снимает подписки producer.
   */
  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    [...this.runs.values()].forEach(run => run.stop());
    this.consumer.destroy();
    this.context?.remove(this);
  }
}

export {AnimationController};
