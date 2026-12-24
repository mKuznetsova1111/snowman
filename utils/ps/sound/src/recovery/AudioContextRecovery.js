import {Howler} from "howler";
import {
  AUDIO_RECOVERY_CLOCK_CHECK_DELAY,
  AUDIO_RECOVERY_CLOCK_THRESHOLD,
  AUDIO_RECOVERY_OPERATION_TIMEOUT,
  AUDIO_RECOVERY_SUSPEND_DELAY,
  AUDIO_RECOVERY_VISIBLE_DELAY,
} from "../constants/audioRecovery";
import {Errors} from "../constants/errors";
import {isIOSDevice} from "../utils/platform";

class AudioContextRecovery {
  /** Признак успешной разблокировки аудио. */
  audioUnlocked = false;

  /** Признак устройства под управлением iOS или iPadOS. */
  isIOS = isIOSDevice();

  /** Текущая попытка разблокировки аудиоконтекста. */
  unlockPromise = null;

  /** Текущая попытка восстановить AudioContext без повторной загрузки звуков. */
  softRecoveryPromise = null;

  /** AudioContext, для которого отслеживаются нативные изменения состояния. */
  observedAudioContext = null;

  /** Предыдущее нативное состояние отслеживаемого AudioContext. */
  audioContextState = null;

  /** Признак возврата страницы после перехода в background. */
  wasBackgrounded = false;

  /** Признак текущего нахождения страницы в background. */
  backgroundActive = false;

  /** Номер browser lifecycle для отмены устаревших восстановлений. */
  lifecycleGeneration = 0;

  constructor({onRecovered} = {}) {
    this.onRecovered = onRecovered;
    Howler.autoUnlock = true;
    Howler.autoSuspend = false;
    this.bindContextStateListener();
  }

  /** Проверяет готовность выбранного аудиобэкенда к воспроизведению. */
  isPlaybackReady(html5 = false) {
    if (!this.audioUnlocked) return false;
    if (html5 || !Howler.usingWebAudio) return true;
    return Howler.ctx?.state === "running" && Howler.state === "running";
  }

  /** Сохраняет начало нового перехода страницы в background. */
  beginBackground() {
    if (this.backgroundActive) return false;
    this.backgroundActive = true;
    this.wasBackgrounded = true;
    this.lifecycleGeneration += 1;
    return true;
  }

  /** Сохраняет возвращение страницы из background. */
  beginForeground() {
    this.backgroundActive = false;
  }

  /** Приостанавливает AudioContext перед уходом страницы в background. */
  suspendForBackground() {
    const context = Howler.ctx;
    if (!context || context.state === "closed") return;

    try {
      context.suspend().then(
        () => {
          if (context === Howler.ctx && context.state === "suspended") Howler.state = "suspended";
        },
        error => console.warn(Errors.failedSuspendAudioContext, error),
      );
    } catch (error) {
      console.warn(Errors.failedSuspendAudioContext, error);
    }
  }

  /** Обрабатывает штатное событие разблокировки Howler. */
  handleHowlerUnlock() {
    const wasUnlocked = this.audioUnlocked;
    this.audioUnlocked = true;
    this.wasBackgrounded = false;
    this.bindContextStateListener();
    if (!wasUnlocked) this.onRecovered?.();
  }

  /** Сбрасывает состояние разблокировки после ошибки воспроизведения. */
  lock() {
    this.audioUnlocked = false;
  }

  /** Восстанавливает AudioContext после пользовательского ввода. */
  async recoverFromGesture() {
    if (this.softRecoveryPromise) {
      const recovered = await this.softRecoveryPromise;
      if (recovered !== false) return recovered;
    }

    const unlocked = await this.unlock();
    if (unlocked) this.completeRecovery();
    return unlocked;
  }

  /** Восстанавливает AudioContext после возвращения страницы. */
  async recoverAfterForeground() {
    if (typeof document !== "undefined" && document.hidden) return null;
    if (!this.audioUnlocked) return false;

    if (this.isIOS && this.wasBackgrounded) {
      let recovered = await this.softRecover();
      if (recovered === null && this.wasBackgrounded && !document.hidden) recovered = await this.softRecover();
      if (!recovered && recovered !== null) console.warn(Errors.softRecoveryAwaitingGesture);
      return recovered;
    }

    const unlocked = await this.unlock();
    if (unlocked) this.completeRecovery();
    return unlocked;
  }

  /** Пытается восстановить AudioContext без повторной загрузки звуков. */
  async softRecover() {
    if (this.softRecoveryPromise) return this.softRecoveryPromise;

    const generation = this.lifecycleGeneration;
    this.softRecoveryPromise = this.performSoftRecovery(generation);
    try {
      return await this.softRecoveryPromise;
    } catch (error) {
      console.warn(Errors.failedSoftRecoverAudioContext, error);
      return false;
    } finally {
      this.softRecoveryPromise = null;
    }
  }

  /** Выполняет задержанный suspend и resume повреждённого AudioContext. */
  async performSoftRecovery(generation) {
    await this.delay(AUDIO_RECOVERY_VISIBLE_DELAY);
    if (!this.isCurrentLifecycle(generation)) return null;

    const context = Howler.ctx;
    if (!context || context.state === "closed") return false;

    const suspended = await this.runContextOperation(() => context.suspend(), Errors.failedSuspendAudioContext);
    if (!suspended) return false;

    await this.delay(AUDIO_RECOVERY_SUSPEND_DELAY);
    if (!this.isCurrentLifecycle(generation) || context !== Howler.ctx) return null;

    const resumed = await this.runContextOperation(() => context.resume(), Errors.failedUnlockAudioContext);
    if (!resumed || context.state !== "running") return false;

    Howler.state = "running";
    const clockRunning = await this.isContextClockRunning(context, generation);
    if (clockRunning === null) return null;
    if (!clockRunning) return false;

    this.completeRecovery();
    console.info(Errors.softRecoveredAudioContext);
    return true;
  }

  /** Выполняет операцию AudioContext с ограничением времени ожидания. */
  async runContextOperation(operation, errorMessage) {
    let timeoutId;
    const timeout = new Promise(resolve => {
      timeoutId = setTimeout(() => {
        console.warn(Errors.audioContextOperationTimeout);
        resolve(false);
      }, AUDIO_RECOVERY_OPERATION_TIMEOUT);
    });
    const result = Promise.resolve()
      .then(operation)
      .then(
        () => true,
        error => {
          console.warn(errorMessage, error);
          return false;
        },
      );

    try {
      return await Promise.race([result, timeout]);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /** Проверяет движение аудиочасов работающего AudioContext. */
  async isContextClockRunning(context, generation) {
    const currentTime = context.currentTime;
    await this.delay(AUDIO_RECOVERY_CLOCK_CHECK_DELAY);
    if (!this.isCurrentLifecycle(generation) || context !== Howler.ctx) return null;
    return context.state === "running" && context.currentTime - currentTime >= AUDIO_RECOVERY_CLOCK_THRESHOLD;
  }

  /** Проверяет актуальность восстановления для текущего browser lifecycle. */
  isCurrentLifecycle(generation) {
    return generation === this.lifecycleGeneration && (typeof document === "undefined" || !document.hidden);
  }

  /** Пытается перевести AudioContext в состояние running. */
  async unlock() {
    if (this.unlockPromise) return this.unlockPromise;

    this.unlockPromise = this.performUnlock();
    try {
      return await this.unlockPromise;
    } finally {
      this.unlockPromise = null;
    }
  }

  /** Выполняет непосредственную разблокировку AudioContext. */
  async performUnlock() {
    if (!Howler.usingWebAudio) return true;

    this.bindContextStateListener();
    const context = Howler.ctx;
    if (!context) return false;

    try {
      await context.resume();
    } catch (error) {
      console.warn(Errors.failedUnlockAudioContext, error);
      return false;
    }

    if (context.state !== "running") return false;
    Howler.state = "running";
    return true;
  }

  /** Отслеживает нативные изменения состояния текущего AudioContext. */
  bindContextStateListener() {
    const context = Howler.ctx;
    if (!context || this.observedAudioContext === context) return;

    this.unbindContextStateListener();
    this.observedAudioContext = context;
    this.audioContextState = context.state;
    context.addEventListener("statechange", this.handleContextStateChange);
  }

  /** Прекращает отслеживание нативного состояния AudioContext. */
  unbindContextStateListener() {
    this.observedAudioContext?.removeEventListener("statechange", this.handleContextStateChange);
    this.observedAudioContext = null;
    this.audioContextState = null;
  }

  /** Восстанавливает AudioContext после interrupted или suspended. */
  handleContextStateChange = () => {
    const context = this.observedAudioContext;
    if (!context || context !== Howler.ctx) return;

    const previousState = this.audioContextState;
    this.audioContextState = context.state;
    if (typeof document !== "undefined" && document.hidden) return;
    if (this.softRecoveryPromise || this.wasBackgrounded) return;
    if (previousState !== "interrupted" && previousState !== "suspended") return;

    this.unlock().then(unlocked => {
      if (unlocked) this.completeRecovery();
    });
  };

  /** Завершает успешное восстановление AudioContext. */
  completeRecovery() {
    this.audioUnlocked = true;
    this.wasBackgrounded = false;
    this.onRecovered?.();
  }

  /** Создаёт задержку перед очередным этапом восстановления. */
  delay(duration) {
    return new Promise(resolve => setTimeout(resolve, duration));
  }

  /** Удаляет listener и сбрасывает незавершённые операции. */
  destroy() {
    this.unbindContextStateListener();
    this.unlockPromise = null;
    this.softRecoveryPromise = null;
    this.backgroundActive = false;
    this.wasBackgrounded = false;
    this.lifecycleGeneration += 1;
    this.audioUnlocked = false;
    this.onRecovered = null;
  }
}

export {AudioContextRecovery};
