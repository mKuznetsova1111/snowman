import {baseProducer} from "@PS/core";
import {Errors} from "../constants/errors";
import {SoundEventMode, SoundEventRetrigger} from "../constants/soundEvents";
import {SoundEventRun} from "./SoundEventRun";

const MODES = new Set(Object.values(SoundEventMode));
const RETRIGGERS = new Set(Object.values(SoundEventRetrigger));
const NO_MATCH = Symbol("no-match");

class SoundEventController {
  /** Создаёт controller с owned consumer и shared SoundManager. */
  constructor({soundManager, producer = baseProducer}) {
    this.soundManager = soundManager;
    this.producer = producer;
    this.consumer = producer.getConsumer();
    this.activations = new Set();
    this.channels = new Map();
  }

  /** Регистрирует sounds для обычных producer events. */
  register(list = []) {
    return this.registerList(list, {isGame: false});
  }

  /** Регистрирует sounds для перехваченных событий конкретной игры. */
  registerGame(gameName, list = []) {
    return this.registerList(list, {isGame: true, gameName});
  }

  /** Нормализует и добавляет список activation-настроек. */
  registerList(list, source) {
    const configs = Array.isArray(list) ? list : [list];
    const registered = configs.map(config => this.normalizeActivation(config, source)).filter(Boolean);
    registered.forEach(activation => this.addActivation(activation));

    let active = true;
    return () => {
      if (!active) return;
      active = false;
      registered.forEach(activation => this.removeActivation(activation));
    };
  }

  /** Приводит пользовательскую настройку к внутреннему activation-формату. */
  normalizeActivation(config = {}, {isGame, gameName}) {
    const eventConfig = isGame ? {topic: "game", type: "event"} : config.event;
    const sourceSounds = config.sounds ?? config.name;
    const sounds = (Array.isArray(sourceSounds) ? sourceSounds : [sourceSounds])
      .filter(Boolean)
      .map(sound => this.normalizeSound(sound, config.options));
    const mode = config.mode ?? (sounds.length <= 1 ? SoundEventMode.single : null);
    const retrigger = config.retrigger ?? SoundEventRetrigger.restart;

    if (
      !eventConfig?.topic ||
      !eventConfig?.type ||
      !sounds.length ||
      sounds.some(sound => !sound.name) ||
      !MODES.has(mode) ||
      !RETRIGGERS.has(retrigger)
    ) {
      console.warn(Errors.invalidSoundEventConfig, config);
      return null;
    }
    if (isGame && (!gameName || !config.event)) {
      console.warn(Errors.invalidSoundEventConfig, config);
      return null;
    }
    if (mode === SoundEventMode.sequence && sounds.some(sound => sound.options.loop)) {
      console.warn(Errors.sequenceLoopNotSupported, config);
      return null;
    }

    return {
      topic: eventConfig.topic,
      type: eventConfig.type,
      event: isGame ? config.event : null,
      gameName: isGame ? gameName : null,
      sounds,
      mode,
      retrigger,
      filter: config.filter,
      runs: new Set(),
      queue: [],
    };
  }

  /** Нормализует строковую или объектную настройку одного звука. */
  normalizeSound(sound, defaultOptions = {}) {
    if (typeof sound === "string") return {name: sound, options: {...defaultOptions}};
    return {name: sound.name, options: {...defaultOptions, ...sound.options}};
  }

  /** Добавляет activation и создаёт общую подписку на его channel. */
  addActivation(activation) {
    const key = this.getChannelKey(activation.topic, activation.type);
    let channel = this.channels.get(key);
    if (!channel) {
      const cleanup = this.consumer.subscribe({
        topic: activation.topic,
        type: activation.type,
        callback: "onProducerEvent",
        context: this,
      });
      channel = {activations: new Set(), cleanup};
      this.channels.set(key, channel);
    }
    channel.activations.add(activation);
    this.activations.add(activation);
  }

  /** Удаляет activation, его runs и неиспользуемую producer-подписку. */
  removeActivation(activation) {
    this.stopActivation(activation);
    this.activations.delete(activation);

    const key = this.getChannelKey(activation.topic, activation.type);
    const channel = this.channels.get(key);
    channel?.activations.delete(activation);
    if (channel?.activations.size) return;
    channel?.cleanup();
    this.channels.delete(key);
  }

  /** Маршрутизирует producer event во все настройки его channel. */
  onProducerEvent(event) {
    const channel = this.channels.get(this.getChannelKey(event.topic, event.type));
    channel?.activations.forEach(activation => {
      const data = this.getActivationData(activation, event);
      if (data === NO_MATCH) return;
      if (!this.checkFilter(activation, data, event)) return;
      this.triggerActivation(activation, data);
    });
  }

  /** Возвращает payload обычного или подходящего game event. */
  getActivationData(activation, event) {
    if (!activation.gameName) return event.data ?? {};
    const {name, event: gameEvent, data} = event.data ?? {};
    if (name !== activation.gameName || gameEvent !== activation.event) return NO_MATCH;
    return data ?? {};
  }

  /** Безопасно применяет пользовательский filter к payload события. */
  checkFilter(activation, data, event) {
    if (typeof activation.filter !== "function") return true;
    try {
      return !!activation.filter(data, event);
    } catch (error) {
      console.warn(Errors.soundEventFilterFailed, error);
      return false;
    }
  }

  /** Применяет retrigger-политику и запускает новый run. */
  triggerActivation(activation, data) {
    const active = activation.runs.size > 0;
    if (activation.retrigger === SoundEventRetrigger.ignore && active) return;
    if (activation.retrigger === SoundEventRetrigger.queue && active) {
      activation.queue.push(data);
      return;
    }
    if (activation.retrigger === SoundEventRetrigger.restart) this.stopActivation(activation);
    this.startRun(activation, data);
  }

  /** Создаёт и запускает один owned SoundEventRun. */
  startRun(activation, data) {
    const run = new SoundEventRun({
      activation,
      soundManager: this.soundManager,
      data,
      onComplete: this.onRunComplete,
    });
    activation.runs.add(run);
    run.start();
    return run;
  }

  /** Удаляет завершённый run и запускает следующий queued event. */
  onRunComplete = run => {
    const {activation} = run;
    activation.runs.delete(run);
    if (activation.runs.size || !activation.queue.length) return;
    this.startRun(activation, activation.queue.shift());
  };

  /** Останавливает runs и очищает очередь одной activation-настройки. */
  stopActivation(activation) {
    activation.queue = [];
    [...activation.runs].forEach(run => run.stop());
  }

  /** Останавливает все sounds, запущенные event controller. */
  stopAll() {
    this.activations.forEach(activation => this.stopActivation(activation));
  }

  /** Удаляет все activation-настройки и их producer-подписки. */
  clear() {
    [...this.activations].forEach(activation => this.removeActivation(activation));
  }

  /** Формирует ключ общей producer-подписки. */
  getChannelKey(topic, type) {
    return `${topic}:${type}`;
  }

  /** Останавливает runs и освобождает все owned subscriptions. */
  destroy() {
    this.stopAll();
    this.consumer.destroy();
    this.activations.clear();
    this.channels.clear();
    this.soundManager = null;
    this.producer = null;
  }
}

export {SoundEventController};
