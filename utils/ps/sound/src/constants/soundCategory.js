export const SoundCategory = {
  /** Фоновая музыка: один активный instance, пауза при скрытии страницы. */
  music: "music",
  /** Короткие звуковые эффекты: параллельные instance, остановка при скрытии страницы. Категория по умолчанию. */
  sfx: "sfx",
};

export const DEFAULT_CATEGORIES = {
  /**
   * Стандартные настройки музыки.
   * Звук включён с полной громкостью, сохраняется на паузе в background
   * и останавливает предыдущую музыку перед запуском нового instance.
   */
  [SoundCategory.music]: {
    muted: false,
    volume: 1,
    pauseOnHidden: true,
    singleInstance: true,
    fade: {in: 0, out: 0},
  },
  /**
   * Стандартные настройки звуковых эффектов и категория SoundManager по умолчанию.
   * Звук включён с полной громкостью, не сохраняется в background
   * и разрешает одновременное воспроизведение нескольких instance.
   */
  [SoundCategory.sfx]: {
    muted: false,
    volume: 1,
    pauseOnHidden: false,
    singleInstance: false,
    fade: {in: 0, out: 0},
  },
};
