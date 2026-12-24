import {SoundPlaybackStatus} from "../constants/soundState";

class TrackedSoundPlayback {
  constructor({onCancel} = {}) {
    this.onCancel = onCancel;
    this.instance = null;
    this.status = SoundPlaybackStatus.pending;
    this.settled = false;
    this.promise = new Promise(resolve => (this.resolve = resolve));
  }

  /** Связывает tracked playback с запущенным SoundInstance. */
  attach(instance) {
    if (this.settled) {
      instance.stop({fadeOut: 0});
      return false;
    }

    this.instance = instance;
    this.status = SoundPlaybackStatus.playing;
    return true;
  }

  /** Завершает playback с указанным терминальным статусом. */
  finish(status, error) {
    if (this.settled) return;
    this.settled = true;
    this.status = status;
    this.onCancel = null;
    this.resolve({status, instance: this.instance, error});
  }

  /** Отменяет pending или активное воспроизведение. */
  cancel() {
    if (this.settled) return;
    const onCancel = this.onCancel;
    this.onCancel = null;
    onCancel?.(this);
    this.finish(SoundPlaybackStatus.cancelled);
    this.instance?.stop({fadeOut: 0});
  }

  /** Останавливает playback через единый публичный handle. */
  stop() {
    if (this.settled) return;
    if (!this.instance) {
      this.cancel();
      return;
    }
    this.instance.stop({fadeOut: 0});
  }
}

export {TrackedSoundPlayback};
