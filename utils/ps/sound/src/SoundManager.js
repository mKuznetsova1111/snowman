import {Howl, Howler} from "howler";
import {SoundInstance, SoundInstanceState} from "./SoundInstance";
import {SoundCategory, DEFAULT_CATEGORIES} from "./constants/soundCategory";
import {Errors} from "./constants/errors";
import {AUDIO_UNLOCK_EVENTS} from "./constants/audioRecovery";
import {SoundPlaybackStatus} from "./constants/soundState";
import {AudioContextRecovery} from "./recovery/AudioContextRecovery";
import {SoundEventController} from "./events/SoundEventController";
import {TrackedSoundPlayback} from "./playback/TrackedSoundPlayback";
import {normalizeFade, normalizeVolume} from "./utils/soundValues";

class SoundManager {
  /** Загруженные звуки, сгруппированные по имени. */
  sounds = new Map();

  /** Активные воспроизведения, сгруппированные по составному ключу name:id. */
  instances = new Map();

  /** Настройки зарегистрированных категорий звуков. */
  categories = new Map();

  /** Слушатели изменения глобального mute. */
  mutedListeners = new Set();

  /** Ключи instance, автоматически поставленных на паузу при скрытии страницы. */
  visibilityPaused = new Set();

  /** Воспроизведения, ожидающие разблокировки аудио. */
  pendingPlays = [];

  /** Управляет разблокировкой и восстановлением AudioContext. */
  audioContextRecovery;

  /** Управляет воспроизведениями, активируемыми producer events. */
  eventController;

  /** Признак установленной подписки на пользовательский ввод. */
  unlockListenersAdded = false;

  /**
   * Создаёт менеджер звуков и восстанавливает сохранённые настройки.
   * @param {object} [options]
   * @param {object} [options.categories] Пользовательские настройки категорий.
   * @param {string} [options.defaultCategory] Категория звука по умолчанию.
   * @param {string} [options.storageKey] Ключ настроек в localStorage.
   */
  constructor({categories = {}, defaultCategory = SoundCategory.sfx, storageKey = "sound_settings"} = {}) {
    this.defaultCategory = defaultCategory;
    this.storageKey = storageKey;

    const saved = this.readSettings();

    this.master = {
      muted: false,
      volume: 1,
      ...saved.master,
    };

    const categoryNames = new Set([
      ...Object.keys(DEFAULT_CATEGORIES),
      ...Object.keys(categories),
      ...Object.keys(saved.categories ?? {}),
    ]);

    categoryNames.forEach(name => {
      const defaultConfig = DEFAULT_CATEGORIES[name] ?? DEFAULT_CATEGORIES[SoundCategory.sfx];
      const customConfig = categories[name] ?? {};
      const savedConfig = saved.categories?.[name] ?? {};

      this.categories.set(name, {
        ...defaultConfig,
        ...customConfig,
        ...savedConfig,
        fade: {
          ...defaultConfig.fade,
          ...customConfig.fade,
          ...savedConfig.fade,
        },
      });
    });

    this.ensureCategory(defaultCategory);

    this.applyMasterSettings();

    this.audioContextRecovery = new AudioContextRecovery({onRecovered: this.handleAudioContextRecovered});

    this.eventController = new SoundEventController({soundManager: this});

    this.addLifecycleListeners();
    this.addUnlockListeners();
  }

  /** Возвращает признак успешной разблокировки аудио. */
  get audioUnlocked() {
    return this.audioContextRecovery?.audioUnlocked ?? false;
  }

  /** Возвращает признак устройства под управлением iOS или iPadOS. */
  get isIOS() {
    return this.audioContextRecovery?.isIOS ?? false;
  }

  /**
   * Загружает звук и сохраняет созданный Howl под указанным именем.
   * @param {object} config Конфигурация загружаемого звука.
   * @returns {Promise<object>} Описание загруженного звука.
   */
  load({name, src, category = this.defaultCategory, volume = 1, fade = {}, options = {}}) {
    if (!name || !src) return Promise.reject(new Error(Errors.nameRequires));

    if (this.sounds.has(name)) return this.sounds.get(name).promise;

    this.ensureCategory(category);

    const {onload, onloaderror, onunlock, ...howlOptions} = options;
    const html5 = howlOptions.html5 ?? false;
    const fadeOverrides = normalizeFade(fade);
    const sound = {
      name,
      category,
      html5,
      baseVolume: normalizeVolume(volume),
      fadeOverrides,
      fade: {...this.getCategory(category).fade, ...fadeOverrides},
      outputVolume: 0,
      howl: null,
      promise: null,
      reject: null,
      cancelled: false,
    };
    sound.outputVolume = this.calculateSoundVolume(sound);
    sound.promise = this.createHowl(sound, {
      src: Array.isArray(src) ? src : [src],
      howlOptions,
      onload,
      onloaderror,
      onunlock,
    });

    this.sounds.set(name, sound);

    sound.promise.catch(() => {
      if (this.sounds.get(name) !== sound) return;
      try {
        sound.howl?.unload();
      } catch (error) {
        console.error(Errors.failedUnloadSound(name), error);
      }
      this.sounds.delete(name);
    });

    return sound.promise;
  }

  /** Создаёт Howl для загружаемого звука. */
  createHowl(sound, {src, howlOptions, onload, onloaderror, onunlock}) {
    const {name, html5} = sound;
    sound.cancelled = false;

    return new Promise((resolve, reject) => {
      sound.reject = reject;
      sound.howl = new Howl({
        ...howlOptions,
        html5,
        src,
        volume: sound.outputVolume,
        onload: () => {
          if (sound.cancelled) return;
          sound.reject = null;
          resolve(sound);
          try {
            onload?.();
          } catch (error) {
            console.error(Errors.onloadCallbackFailed, error);
          }
        },
        onloaderror: (id, error) => {
          if (sound.cancelled) return;
          const loadError = new Error(Errors.failedLoadSound(name, error));

          loadError.name = "SoundLoadError";
          loadError.soundId = id;
          loadError.soundName = name;
          loadError.soundSource = src;
          loadError.details = error;
          sound.reject = null;
          reject(loadError);

          try {
            onloaderror?.(id, error);
          } catch (callbackError) {
            console.error(Errors.onloaderrorCallbackFailed, callbackError);
          }
        },
        onunlock: () => {
          this.audioContextRecovery.handleHowlerUnlock();
          try {
            onunlock?.();
          } catch (error) {
            console.error(Errors.onunlockCallbackFailed, error);
          }
        },
      });
    });
  }

  /** Загружает список звуков параллельно. */
  loadList(list = []) {
    return Promise.all(list.map(config => this.load(config)));
  }

  /** Проверяет, зарегистрирован ли звук с указанным именем. */
  has(name) {
    return this.sounds.has(name);
  }

  /** Регистрирует sounds для обычных producer events. */
  registerEventSounds(list) {
    return this.eventController.register(list);
  }

  /** Регистрирует sounds для перехваченных событий конкретной игры. */
  registerGameEventSounds(gameName, list) {
    return this.eventController.registerGame(gameName, list);
  }

  /** Останавливает все воспроизведения, запущенные producer events. */
  stopEventSounds() {
    this.eventController.stopAll();
  }

  /** Удаляет все event activation-настройки и останавливает их sounds. */
  clearEventSounds() {
    this.eventController.clear();
  }

  /**
   * Запускает звук и возвращает объект управления воспроизведением.
   * @param {string} name Имя загруженного звука.
   * @param {object} [options] Параметры конкретного воспроизведения.
   * @returns {SoundInstance|null}
   */
  play(name, options = {}) {
    return this.requestPlay(name, options);
  }

  /** Запускает отслеживаемое воспроизведение с терминальным Promise. */
  playTracked(name, options = {}) {
    const playback = new TrackedSoundPlayback({onCancel: value => this.removePendingPlayback(value)});
    this.requestPlay(name, options, playback);
    return playback;
  }

  /** Запускает звук сразу либо добавляет его в pending queue. */
  requestPlay(name, options = {}, playback) {
    const sound = this.sounds.get(name);
    if (!sound) {
      console.warn(Errors.soundNotLoaded(name));
      playback?.finish(SoundPlaybackStatus.skipped);
      return null;
    }

    const category = this.getCategory(sound.category);

    if (this.master.muted || category.muted || (typeof document !== "undefined" && document.hidden)) {
      if (category.singleInstance) this.enqueuePlay(name, options, playback);
      else playback?.finish(SoundPlaybackStatus.skipped);
      return null;
    }

    if (!this.isPlaybackContextReady(sound)) {
      this.enqueuePlay(name, options, playback);
      return null;
    }

    return this.startPlayback(sound, options, playback);
  }

  /** Создаёт и настраивает новый instance воспроизведения. */
  startPlayback(sound, {loop = false, volume = 1, rate = 1, sprite, stopPrevious, fadeIn} = {}, playback) {
    if (sprite !== undefined && !sound.howl._sprite?.[sprite]) {
      console.warn(Errors.spriteNotDefined(sprite, sound.name));
      playback?.finish(SoundPlaybackStatus.error, new Error(Errors.spriteNotDefined(sprite, sound.name)));
      return null;
    }

    const category = this.getCategory(sound.category);
    if (stopPrevious ?? category.singleInstance) this.stopCategory(sound.category);

    let id;
    try {
      id = sprite === undefined ? sound.howl.play() : sound.howl.play(sprite);
    } catch (error) {
      console.error(Errors.failedPlaySound(sound.name), error);
      playback?.finish(SoundPlaybackStatus.error, error);
      return null;
    }
    if (id == null) {
      playback?.finish(SoundPlaybackStatus.error, new Error(Errors.failedPlaySound(sound.name)));
      return null;
    }

    let instance;
    instance = new SoundInstance({
      sound,
      id,
      volume,
      loop,
      rate,
      canResume: () => this.canStartPlayback(sound.category, sound),
      onResumeBlocked: () => {
        this.visibilityPaused.add(this.getInstanceKey(instance));
      },
    });

    if (playback && !playback.attach(instance)) return null;

    this.instances.set(this.getInstanceKey(instance), instance);

    sound.howl.loop(loop, id);
    sound.howl.rate(rate, id);

    const fadeInDuration = instance.getFadeDuration("in", fadeIn);
    if (fadeInDuration > 0) instance.fadeIn(fadeInDuration);
    else instance.applyVolume();

    instance.eventHandlers.play = () => {
      instance.state = SoundInstanceState.playing;
      if (typeof document !== "undefined" && document.hidden && category.pauseOnHidden) {
        instance.pause({fadeOut: 0});
        this.visibilityPaused.add(this.getInstanceKey(instance));
        return;
      }
      this.visibilityPaused.delete(this.getInstanceKey(instance));
    };

    instance.eventHandlers.playerror = (_id, error) => {
      console.warn(Errors.playbackFailed(sound.name), error);

      playback?.finish(SoundPlaybackStatus.error, error);

      this.removeInstance(instance);

      if (!sound.html5) this.audioContextRecovery.lock();
      if (category.singleInstance && !playback)
        this.enqueuePlay(sound.name, {loop, volume, rate, sprite, stopPrevious, fadeIn});
    };

    instance.eventHandlers.end = () => {
      if (instance.loop) return;
      playback?.finish(SoundPlaybackStatus.ended);
      this.removeInstance(instance);
    };

    instance.eventHandlers.stop = () => {
      playback?.finish(SoundPlaybackStatus.stopped);
      this.removeInstance(instance);
    };

    sound.howl.on("play", instance.eventHandlers.play, id);
    sound.howl.once("playerror", instance.eventHandlers.playerror, id);
    sound.howl.on("end", instance.eventHandlers.end, id);
    sound.howl.once("stop", instance.eventHandlers.stop, id);

    return instance;
  }

  /** Проверяет возможность запуска звука указанной категории. */
  canStartPlayback(category, sound) {
    if (typeof document !== "undefined" && document.hidden) return false;
    if (this.master.muted || this.getCategory(category).muted) return false;
    return this.isPlaybackContextReady(sound);
  }

  /** Проверяет готовность аудиоконтекста к воспроизведению. */
  isPlaybackContextReady(sound) {
    return this.audioContextRecovery.isPlaybackReady(sound?.html5);
  }

  /** Добавляет воспроизведение в очередь до разблокировки аудио. */
  enqueuePlay(name, options, playback) {
    const sound = this.sounds.get(name);
    if (!sound) return;

    const category = this.getCategory(sound.category);

    if (options.stopPrevious ?? category.singleInstance) {
      const removed = this.pendingPlays.filter(item => this.sounds.get(item.name)?.category === sound.category);
      removed.forEach(item => item.playback?.finish(SoundPlaybackStatus.cancelled));
      this.pendingPlays = this.pendingPlays.filter(item => !removed.includes(item));
    }

    this.pendingPlays.push({name, options, playback});
  }

  /** Запускает все ожидающие воспроизведения из очереди. */
  flushPendingPlays({html5} = {}) {
    const pending = this.pendingPlays.filter(item => {
      const sound = this.sounds.get(item.name);
      return html5 === undefined || sound?.html5 === html5;
    });

    this.pendingPlays = this.pendingPlays.filter(item => !pending.includes(item));

    pending.forEach(({name, options, playback}) => {
      if (playback?.settled) return;
      this.requestPlay(name, options, playback);
    });
  }

  /** Удаляет отменённый tracked playback из pending queue. */
  removePendingPlayback(playback) {
    this.pendingPlays = this.pendingPlays.filter(item => item.playback !== playback);
  }

  /** Удаляет из очереди воспроизведения по имени или категории. */
  removePendingPlays({name, category} = {}) {
    if (name === undefined && category === undefined) {
      this.pendingPlays.forEach(item => item.playback?.finish(SoundPlaybackStatus.cancelled));
      this.pendingPlays = [];
      return;
    }

    const removed = this.pendingPlays.filter(item => {
      const sound = this.sounds.get(item.name);
      if (name !== undefined && item.name !== name) return false;
      if (category !== undefined && sound?.category !== category) return false;
      return true;
    });

    removed.forEach(item => item.playback?.finish(SoundPlaybackStatus.cancelled));
    this.pendingPlays = this.pendingPlays.filter(item => !removed.includes(item));
  }

  /** Ставит все instance указанного звука на паузу. */
  pause(name, options = {}) {
    this.applyInstanceAction("pause", {name}, options);
  }

  /** Продолжает воспроизведение всех instance указанного звука. */
  resume(name, options = {}) {
    this.applyInstanceAction("resume", {name}, options);
  }

  /** Останавливает все instance указанного звука. */
  stop(name, options = {}) {
    this.removePendingPlays({name});
    this.applyInstanceAction("stop", {name}, options);
  }

  /** Ставит на паузу все instance указанной категории. */
  pauseCategory(category, options = {}) {
    this.applyInstanceAction("pause", {category}, options);
  }

  /** Продолжает воспроизведение всех instance указанной категории. */
  resumeCategory(category, options = {}) {
    this.applyInstanceAction("resume", {category}, options);
  }

  /** Останавливает все instance указанной категории. */
  stopCategory(category, options = {}) {
    this.removePendingPlays({category});
    this.applyInstanceAction("stop", {category}, options);
  }

  /** Останавливает все активные instance. */
  stopAll(options = {}) {
    this.removePendingPlays();
    this.applyInstanceAction("stop", {}, options);
  }

  /** Останавливает и выгружает звук из памяти. */
  unload(name) {
    const sound = this.sounds.get(name);
    if (!sound) return;

    this.stop(name, {fadeOut: 0});

    this.sounds.delete(name);

    sound.cancelled = true;

    const error = new Error(Errors.unloadedBeforeLoading(name));
    error.name = "AbortError";

    sound.reject?.(error);
    sound.howl.unload();
  }

  /** Регистрирует новую категорию или обновляет существующую. */
  registerCategory(name, config = {}) {
    const current = this.categories.get(name) ?? DEFAULT_CATEGORIES[SoundCategory.sfx];

    this.categories.set(name, {
      ...current,
      ...config,
      fade: {...current.fade, ...config.fade},
    });
    this.saveSettings();
    this.updateCategoryVolume(name);
  }

  /** Включает или выключает mute глобально либо для отдельной категории. */
  setMuted(muted, category) {
    const masterChanged = category === undefined && this.master.muted !== !!muted;
    if (category === undefined) {
      this.master.muted = !!muted;
      this.applyMasterSettings();
    } else {
      this.ensureCategory(category).muted = !!muted;
      this.updateCategoryVolume(category);
    }

    if (muted) {
      const removed = this.pendingPlays.filter(item => {
        const sound = this.sounds.get(item.name);
        if (!sound) return true;
        if (category !== undefined && sound.category !== category) return false;
        return !this.getCategory(sound.category).singleInstance;
      });

      removed.forEach(item => item.playback?.finish(SoundPlaybackStatus.cancelled));
      this.pendingPlays = this.pendingPlays.filter(item => !removed.includes(item));
    }

    this.saveSettings();
    if (!muted) {
      this.resumeVisibilityPaused();
      this.flushPendingPlays();
    }
    if (masterChanged) this.mutedListeners.forEach(listener => listener());
  }

  /** Подписывает на изменение глобального mute. */
  subscribeMuted(listener) {
    this.mutedListeners.add(listener);
    return () => this.mutedListeners.delete(listener);
  }

  /** Возвращает состояние mute глобально либо для отдельной категории. */
  isMuted(category) {
    return category === undefined ? this.master.muted : this.ensureCategory(category).muted;
  }

  /** Устанавливает громкость глобально либо для отдельной категории. */
  setVolume(volume, category) {
    const normalized = normalizeVolume(volume);

    if (category === undefined) {
      this.master.volume = normalized;
      this.applyMasterSettings();
    } else {
      this.ensureCategory(category).volume = normalized;
      this.updateCategoryVolume(category);
    }

    this.saveSettings();
  }

  /** Возвращает громкость глобально либо для отдельной категории. */
  getVolume(category) {
    return category === undefined ? this.master.volume : this.ensureCategory(category).volume;
  }

  /** Возвращает настройки категории, при необходимости создавая её. */
  getCategory(name) {
    return this.ensureCategory(name);
  }

  /** Гарантирует наличие категории и возвращает её настройки. */
  ensureCategory(name) {
    if (!this.categories.has(name)) {
      const defaults = DEFAULT_CATEGORIES[SoundCategory.sfx];
      this.categories.set(name, {...defaults, fade: {...defaults.fade}});
    }

    return this.categories.get(name);
  }

  /** Рассчитывает громкость звука с учётом настроек его категории. */
  calculateSoundVolume(sound) {
    const category = this.getCategory(sound.category);
    return category.muted ? 0 : sound.baseVolume * category.volume;
  }

  /** Пересчитывает громкость и fade-настройки всех звуков категории. */
  updateCategoryVolume(category) {
    this.sounds.forEach(sound => {
      if (sound.category !== category) return;

      sound.outputVolume = this.calculateSoundVolume(sound);
      sound.fade = {...this.getCategory(category).fade, ...sound.fadeOverrides};
    });

    this.getInstances({category}).forEach(instance => instance.applyVolume());
  }

  /** Применяет глобальные mute и volume к Howler. */
  applyMasterSettings() {
    Howler.volume(this.master.volume);
    Howler.mute(this.master.muted);
  }

  /** Возвращает активные instance, соответствующие переданному фильтру. */
  getInstances({name, category} = {}) {
    return [...this.instances.values()].filter(instance => {
      if (name !== undefined && instance.name !== name) return false;
      if (category !== undefined && instance.category !== category) return false;
      return true;
    });
  }

  /** Вызывает указанное действие у всех instance, соответствующих фильтру. */
  applyInstanceAction(action, filter = {}, options = {}) {
    this.getInstances(filter).forEach(instance => {
      if (action === "resume" && !this.canStartPlayback(instance.category, instance.sound)) {
        this.visibilityPaused.add(this.getInstanceKey(instance));
        return;
      }
      instance[action]?.(options);
    });
  }

  /** Формирует уникальный ключ instance из имени звука и Howler id. */
  getInstanceKey(instance) {
    return `${instance.name}:${instance.id}`;
  }

  /** Удаляет завершённый instance и освобождает связанные listeners. */
  removeInstance(instance) {
    const key = this.getInstanceKey(instance);
    if (!this.instances.has(key)) return;

    instance.dispose();
    instance.state = SoundInstanceState.stopped;

    this.instances.delete(key);
    this.visibilityPaused.delete(key);
  }

  /** Обрабатывает скрытие и возвращение страницы. */
  handleVisibilityChange = () => {
    if (document.hidden) {
      this.handleBackground();
      return;
    }

    this.handleForeground();
  };

  /** Приостанавливает активные instance перед уходом страницы в background. */
  handlePageHide = () => {
    this.handleBackground();
  };

  /** Приостанавливает звуки и AudioContext перед уходом в background. */
  handleBackground() {
    if (!this.audioContextRecovery.beginBackground()) return;
    if (this.isIOS) Howler.mute(true);
    this.pauseVisibilityInstances();
    this.stopBackgroundTransientInstances();
    this.audioContextRecovery.suspendForBackground();
  }

  /** Останавливает одноразовые звуки перед приостановкой AudioContext. */
  stopBackgroundTransientInstances() {
    this.instances.forEach(instance => {
      if (!this.getCategory(instance.category).pauseOnHidden) instance.stop({fadeOut: 0});
    });

    const removed = this.pendingPlays.filter(item => {
      const sound = this.sounds.get(item.name);
      return !sound || !this.getCategory(sound.category).singleInstance;
    });

    removed.forEach(item => item.playback?.finish(SoundPlaybackStatus.cancelled));

    this.pendingPlays = this.pendingPlays.filter(item => !removed.includes(item));
  }

  /** Восстанавливает звуки после возврата страницы из page cache. */
  handlePageShow = () => {
    this.handleForeground();
  };

  /** Восстанавливает настройки и звуки после возврата страницы. */
  handleForeground() {
    this.audioContextRecovery.beginForeground();
    if (this.isIOS) this.applyMasterSettings();
    this.restoreVisibilityPaused();
  }

  /** Продолжает ожидающие Web Audio воспроизведения после восстановления контекста. */
  handleAudioContextRecovered = () => {
    this.resumeVisibilityPaused({html5: false});
    this.flushPendingPlays();
  };

  /** Сохраняет и приостанавливает воспроизведения скрываемых категорий. */
  pauseVisibilityInstances({html5} = {}) {
    this.instances.forEach((instance, key) => {
      if (html5 !== undefined && instance.sound.html5 !== html5) return;
      if (!this.getCategory(instance.category).pauseOnHidden) return;
      if (instance.state === SoundInstanceState.paused || instance.state === SoundInstanceState.stopped) return;

      this.visibilityPaused.add(key);
      instance.pause({fadeOut: 0});
    });
  }

  /** Разблокирует AudioContext после пользовательского ввода. */
  handleUserGesture = async () => {
    this.resumeVisibilityPaused({html5: true});
    this.flushPendingPlays({html5: true});

    if (!this.hasWebAudioSounds()) return;
    await this.audioContextRecovery.recoverFromGesture();
  };

  /** Восстанавливает автоматически приостановленные звуки после разблокировки контекста. */
  async restoreVisibilityPaused() {
    if (typeof document !== "undefined" && document.hidden) return;

    this.resumeVisibilityPaused({html5: true});
    this.flushPendingPlays({html5: true});

    if (!this.hasWebAudioSounds()) return;
    await this.audioContextRecovery.recoverAfterForeground();
  }

  /** Проверяет наличие звуков, использующих Web Audio. */
  hasWebAudioSounds() {
    return [...this.sounds.values()].some(sound => !sound.html5);
  }

  /** Продолжает воспроизведение instance, приостановленных из-за скрытия страницы. */
  resumeVisibilityPaused({html5} = {}) {
    [...this.visibilityPaused].forEach(key => {
      const instance = this.instances.get(key);
      if (!instance) {
        this.visibilityPaused.delete(key);
        return;
      }
      if (html5 !== undefined && instance.sound.html5 !== html5) return;

      instance.resume();
      if (instance.state === SoundInstanceState.starting || instance.state === SoundInstanceState.playing)
        this.visibilityPaused.delete(key);
    });
  }

  /** Подписывается на browser lifecycle events. */
  addLifecycleListeners() {
    if (typeof window === "undefined") return;

    document.addEventListener("visibilitychange", this.handleVisibilityChange);
    window.addEventListener("pagehide", this.handlePageHide);
    window.addEventListener("pageshow", this.handlePageShow);
  }

  /** Подписывается на пользовательский ввод для разблокировки AudioContext. */
  addUnlockListeners() {
    if (typeof window === "undefined" || this.unlockListenersAdded) return;

    this.unlockListenersAdded = true;
    AUDIO_UNLOCK_EVENTS.forEach(event =>
      window.addEventListener(event, this.handleUserGesture, {capture: true, passive: true}),
    );
  }

  /** Удаляет listeners разблокировки AudioContext. */
  removeUnlockListeners() {
    if (typeof window === "undefined" || !this.unlockListenersAdded) return;

    this.unlockListenersAdded = false;
    AUDIO_UNLOCK_EVENTS.forEach(event => window.removeEventListener(event, this.handleUserGesture, true));
  }

  /** Читает сохранённые настройки звука из localStorage. */
  readSettings() {
    if (typeof window === "undefined") return {};

    try {
      return JSON.parse(window.localStorage.getItem(this.storageKey)) ?? {};
    } catch (error) {
      return {};
    }
  }

  /** Сохраняет глобальные и категорийные настройки в localStorage. */
  saveSettings() {
    if (typeof window === "undefined") return;

    const categories = Object.fromEntries(this.categories);

    try {
      window.localStorage.setItem(this.storageKey, JSON.stringify({master: this.master, categories}));
    } catch (error) {}
  }

  /** Удаляет listeners, останавливает звуки и освобождает ресурсы Howler. */
  destroy() {
    if (typeof window !== "undefined") {
      document.removeEventListener("visibilitychange", this.handleVisibilityChange);
      window.removeEventListener("pagehide", this.handlePageHide);
      window.removeEventListener("pageshow", this.handlePageShow);
    }

    this.removeUnlockListeners();
    this.eventController.destroy();
    this.audioContextRecovery.destroy();

    [...this.sounds.keys()].forEach(name => this.unload(name));

    this.instances.clear();
    this.visibilityPaused.clear();
    this.mutedListeners.clear();

    this.pendingPlays = [];
  }
}

const soundManager = new SoundManager();

export {DEFAULT_CATEGORIES, SoundCategory, SoundManager, soundManager};
