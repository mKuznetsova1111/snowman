import {SoundEventMode} from "../constants/soundEvents";
import {SoundPlaybackStatus} from "../constants/soundState";

class SoundEventRun {
  constructor({activation, soundManager, data, onComplete}) {
    this.activation = activation;
    this.soundManager = soundManager;
    this.data = data;
    this.onComplete = onComplete;
    this.playbacks = new Set();
    this.cancelled = false;
  }

  /** Запускает configured sounds и возвращает Promise завершения run. */
  start() {
    this.promise = this.execute()
      .catch(error => ({status: SoundPlaybackStatus.error, error}))
      .then(result => {
        this.onComplete?.(this, result);
        return result;
      });
    return this.promise;
  }

  /** Выбирает способ запуска звуков согласно mode настройки. */
  execute() {
    const {mode, sounds} = this.activation;
    if (mode === SoundEventMode.random) {
      const sound = sounds[Math.floor(Math.random() * sounds.length)];
      return this.playSound(sound);
    }
    if (mode === SoundEventMode.parallel) return this.playParallel(sounds);
    if (mode === SoundEventMode.sequence) return this.playSequence(sounds);
    return this.playSound(sounds[0]);
  }

  /** Запускает один tracked sound и ожидает его завершения. */
  async playSound(sound) {
    if (this.cancelled || !sound) return {status: SoundPlaybackStatus.cancelled};
    const playback = this.soundManager.playTracked(sound.name, sound.options);
    this.playbacks.add(playback);
    const result = await playback.promise;
    this.playbacks.delete(playback);
    return result;
  }

  /** Запускает все звуки одновременно и ожидает их завершения. */
  async playParallel(sounds) {
    const results = await Promise.all(sounds.map(sound => this.playSound(sound)));
    const incomplete = results.find(result => result.status !== SoundPlaybackStatus.ended);
    return {
      status: this.cancelled ? SoundPlaybackStatus.cancelled : (incomplete?.status ?? SoundPlaybackStatus.ended),
      results,
    };
  }

  /** Проигрывает звуки последовательно до завершения или отмены. */
  async playSequence(sounds) {
    const results = [];
    for (const sound of sounds) {
      const result = await this.playSound(sound);
      results.push(result);
      if (this.cancelled || result.status !== SoundPlaybackStatus.ended) return {status: result.status, results};
    }
    return {status: SoundPlaybackStatus.ended, results};
  }

  /** Останавливает только принадлежащие run воспроизведения. */
  stop() {
    if (this.cancelled) return;
    this.cancelled = true;
    this.playbacks.forEach(playback => playback.cancel());
    this.playbacks.clear();
  }
}

export {SoundEventRun};
