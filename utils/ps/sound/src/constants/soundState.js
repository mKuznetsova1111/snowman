export const SoundInstanceState = {
  starting: "starting",
  playing: "playing",
  paused: "paused",
  stopped: "stopped",
};

export const SoundPlaybackStatus = {
  /** Воспроизведение ожидает запуска. */
  pending: "pending",
  /** SoundInstance создан и начал воспроизведение. */
  playing: SoundInstanceState.playing,
  /** Звук завершился естественно. */
  ended: "ended",
  /** Воспроизведение было остановлено через SoundInstance. */
  stopped: SoundInstanceState.stopped,
  /** Воспроизведение не удалось запустить или продолжить. */
  error: "error",
  /** Запрос не был запущен из-за текущих настроек или состояния. */
  skipped: "skipped",
  /** Запрос был отменён до естественного завершения. */
  cancelled: "cancelled",
};
