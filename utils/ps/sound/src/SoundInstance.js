import {SoundInstanceState} from "./constants/soundState";
import {normalizeDuration, normalizeVolume} from "./utils/soundValues";

class SoundInstance {
  /** Описание загруженного звука и связанный экземпляр Howl. */
  sound;

  /** Идентификатор конкретного воспроизведения внутри Howl. */
  id;

  /** Текущее состояние воспроизведения. */
  state;

  /** Отложенное действие, которое выполнится после fade-out: pause или stop. */
  transition;

  /** Активный callback завершения fade, необходимый для корректной отмены. */
  fadeCallback;

  eventHandlers;

  /**
   * Создаёт объект управления одним воспроизведением звука.
   * @param {object} options
   * @param {object} options.sound Описание загруженного звука.
   * @param {number} options.id Идентификатор Howler.
   * @param {number} [options.volume=1] Локальная громкость экземпляра.
   * @param {boolean} [options.loop=false] Зацикливать ли воспроизведение.
   * @param {number} [options.rate=1] Скорость воспроизведения.
   * @param {Function} [options.canResume] Проверка возможности продолжить воспроизведение.
   * @param {Function} [options.onResumeBlocked] Обработчик заблокированного resume.
   */
  constructor({sound, id, volume = 1, loop = false, rate = 1, canResume, onResumeBlocked}) {
    this.sound = sound;
    this.id = id;
    this._volume = normalizeVolume(volume);
    this._loop = !!loop;
    this._rate = Number(rate) || 1;
    this.state = SoundInstanceState.starting;
    this.transition = null;
    this.fadeCallback = null;
    this.eventHandlers = {};
    this.canResume = canResume;
    this.onResumeBlocked = onResumeBlocked;
  }

  /** Возвращает имя загруженного звука. */
  get name() {
    return this.sound.name;
  }

  /** Возвращает категорию звука. */
  get category() {
    return this.sound.category;
  }

  /** Проверяет, воспроизводится ли данный Howler instance. */
  get playing() {
    return this.sound.howl.playing(this.id);
  }

  /** Проверяет, находится ли instance на паузе. */
  get paused() {
    return this.state === SoundInstanceState.paused;
  }

  /** Устанавливает локальную громкость и отменяет текущий fade. */
  set volume(value) {
    this.cancelFade();
    this.transition = null;
    this._volume = normalizeVolume(value);
    this.applyVolume();
  }

  /** Возвращает локальную громкость instance. */
  get volume() {
    return this._volume;
  }

  /** Включает или выключает зацикливание данного instance. */
  set loop(value) {
    this._loop = !!value;
    this.sound.howl.loop(this._loop, this.id);
  }

  /** Возвращает текущее состояние зацикливания. */
  get loop() {
    return this._loop;
  }

  /** Устанавливает скорость воспроизведения. */
  set rate(value) {
    this._rate = Number(value) || 1;
    this.sound.howl.rate(this._rate, this.id);
  }

  /** Возвращает скорость воспроизведения. */
  get rate() {
    return this._rate;
  }

  /**
   * Ставит звук на паузу, при необходимости предварительно выполняя fade-out.
   * @param {object} [options]
   * @param {number} [options.fadeOut] Длительность fade-out в миллисекундах.
   */
  pause({fadeOut} = {}) {
    if (![SoundInstanceState.starting, SoundInstanceState.playing].includes(this.state)) return this;

    const duration = this.getFadeDuration("out", fadeOut);
    if (!duration) return this.pauseImmediately();

    this.transition = "pause";
    this.runFade(this.sound.howl.volume(this.id), 0, duration, () => this.pauseImmediately());
    return this;
  }

  /** Немедленно ставит звук на паузу без fade. */
  pauseImmediately() {
    this.cancelFade();
    this.transition = null;

    this.sound.howl.pause(this.id);
    this.state = SoundInstanceState.paused;
    return this;
  }

  /**
   * Продолжает воспроизведение, при необходимости выполняя fade-in.
   * @param {object} [options]
   * @param {number} [options.fadeIn] Длительность fade-in в миллисекундах.
   */
  resume({fadeIn} = {}) {
    const duration = this.getFadeDuration("in", fadeIn);

    if (this.canResume && !this.canResume()) {
      this.onResumeBlocked?.();
      return this;
    }

    if (this.transition === "pause") {
      this.cancelFade();
      this.transition = null;
      if (duration) this.fadeIn(duration);
      else this.applyVolume();
      return this;
    }

    if (this.state !== SoundInstanceState.paused) return this;

    try {
      this.sound.howl.play(this.id);
      this.state = SoundInstanceState.starting;
    } catch {
      return this;
    }
    if (duration) this.fadeIn(duration);
    else this.applyVolume();
    return this;
  }

  /**
   * Останавливает звук, при необходимости предварительно выполняя fade-out.
   * @param {object} [options]
   * @param {number} [options.fadeOut] Длительность fade-out в миллисекундах.
   */
  stop({fadeOut} = {}) {
    if (this.state === SoundInstanceState.stopped) return this;

    const duration = this.getFadeDuration("out", fadeOut);
    if (duration && this.state === SoundInstanceState.playing) {
      this.transition = "stop";
      this.runFade(this.sound.howl.volume(this.id), 0, duration, () => this.stopImmediately());
      return this;
    }

    return this.stopImmediately();
  }

  /** Немедленно останавливает звук без fade. */
  stopImmediately() {
    this.cancelFade();
    this.transition = null;

    this.sound.howl.stop(this.id);
    this.state = SoundInstanceState.stopped;
    return this;
  }

  /**
   * Плавно изменяет локальную громкость до указанного значения.
   * @param {number} volume Целевая громкость в диапазоне 0..1.
   * @param {number} [duration=500] Длительность перехода в миллисекундах.
   */
  fadeTo(volume, duration = 500) {
    this.transition = null;
    this._volume = normalizeVolume(volume);
    this.runFade(this.sound.howl.volume(this.id), this.getEffectiveVolume(), duration);
    return this;
  }

  /**
   * Плавно проявляет звук от нулевой до целевой громкости.
   * @param {number} [duration] Длительность fade-in.
   * @param {number} [volume] Целевая локальная громкость.
   */
  fadeIn(duration, volume = this.volume) {
    const fadeDuration = this.getFadeDuration("in", duration);

    this.transition = null;
    this._volume = normalizeVolume(volume);
    this.sound.howl.volume(0, this.id);
    this.runFade(0, this.getEffectiveVolume(), fadeDuration);
    return this;
  }

  /**
   * Плавно убирает громкость звука до нуля.
   * @param {number} [duration] Длительность fade-out.
   * @param {object} [options]
   * @param {boolean} [options.stop=true] Остановить ли звук после fade-out.
   */
  fadeOut(duration, {stop = true} = {}) {
    const fadeDuration = this.getFadeDuration("out", duration);

    this.transition = stop ? "stop" : null;
    this.runFade(this.sound.howl.volume(this.id), 0, fadeDuration, () => {
      if (stop) this.stopImmediately();
    });
    return this;
  }

  /** Запускает Howler fade и регистрирует callback завершения. */
  runFade(from, to, duration, onComplete) {
    this.cancelFade();
    const fadeDuration = normalizeDuration(duration);

    if (!fadeDuration || from === to) {
      this.sound.howl.volume(to, this.id);
      onComplete?.();
      return;
    }

    if (onComplete) {
      this.fadeCallback = () => {
        this.fadeCallback = null;
        onComplete();
      };
      this.sound.howl.once("fade", this.fadeCallback, this.id);
    }

    this.sound.howl.fade(from, to, fadeDuration, this.id);
  }

  /** Отменяет текущий fade, сохраняя достигнутую громкость. */
  cancelFade() {
    if (this.fadeCallback) {
      this.sound.howl.off("fade", this.fadeCallback, this.id);
      this.fadeCallback = null;
    }

    const currentVolume = this.sound.howl.volume(this.id);
    this.sound.howl.volume(currentVolume, this.id);
  }

  /** Удаляет временные listeners и ссылки перехода перед удалением instance. */
  dispose() {
    if (this.fadeCallback) this.sound.howl.off("fade", this.fadeCallback, this.id);

    Object.entries(this.eventHandlers).forEach(([event, handler]) => this.sound.howl.off(event, handler, this.id));

    this.fadeCallback = null;
    this.eventHandlers = {};
    this.canResume = null;
    this.onResumeBlocked = null;
    this.transition = null;
  }

  /** Применяет рассчитанную итоговую громкость к Howler instance. */
  applyVolume() {
    if (this.transition === "pause") {
      this.pauseImmediately();
      return;
    }

    if (this.transition === "stop") {
      this.stopImmediately();
      return;
    }

    this.cancelFade();
    this.sound.howl.volume(this.getEffectiveVolume(), this.id);
  }

  /** Рассчитывает громкость с учётом категории, звука и instance. */
  getEffectiveVolume() {
    return this.sound.outputVolume * this.volume;
  }

  /** Возвращает длительность fade с учётом локального переопределения. */
  getFadeDuration(direction, override) {
    const duration = override ?? this.sound.fade?.[direction] ?? 0;
    return normalizeDuration(duration);
  }
}

export {SoundInstance, SoundInstanceState};
