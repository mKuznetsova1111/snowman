import {baseProducer} from "@PS/core";
import {Loader} from "@PS/scene";
import {
  SoundCategory,
  SoundEventMode,
  SoundEventRetrigger,
  SoundPlaybackStatus,
  soundLoadersManager,
  soundManager,
} from "./index";

/**
 * Конфигурация загрузки одного звука.
 *
 * @typedef {object} SoundLoadConfig
 * @property {string} name Уникальное имя, по которому звук будет доступен в SoundManager.
 * @property {string|string[]} src URL файла или список альтернативных форматов в порядке приоритета.
 * @property {"music"|"sfx"|string} [category="sfx"] Категория с общими volume, mute, fade и lifecycle-настройками.
 * @property {number} [volume=1] Базовая громкость звука от 0 до 1 до применения громкости категории и instance.
 * @property {{in?: number, out?: number}} [fade] Fade-in и fade-out по умолчанию в миллисекундах.
 * @property {object} [options] Дополнительные параметры конструктора Howl.
 * @property {boolean} [options.html5=false] Использовать HTML5 Audio вместо Web Audio; полезно для длинной музыки и стриминга.
 * @property {boolean|string} [options.preload=true] Режим предварительной загрузки Howler.
 * @property {string[]} [options.format] Явные форматы источников, если формат невозможно определить по URL.
 * @property {number} [options.pool=5] Размер пула одновременно неактивных Howler sound nodes.
 * @property {object} [options.sprite] Карта аудиоспрайтов в формате `{name: [start, duration, loop]}`.
 * @property {object} [options.xhr] Настройки XHR для Web Audio: method, headers и withCredentials.
 * @property {Function} [options.onload] Callback успешной загрузки.
 * @property {Function} [options.onloaderror] Callback ошибки загрузки `(id, error)`.
 * @property {Function} [options.onunlock] Callback разблокировки аудио после пользовательского ввода.
 */

/**
 * 1. Загрузка одного звука через soundManager.load().
 * load() возвращает Promise и повторно не загружает уже зарегистрированное name.
 * Дождитесь Promise до play() или регистрации event activation, если событие может прийти сразу.
 */
function loadSingleSound() {
  return soundManager.load({
    name: "background",
    src: ["/sounds/background.webm", "/sounds/background.mp3"],
    category: SoundCategory.music,
    volume: 0.8,
    fade: {
      in: 1000,
      out: 500,
    },
    options: {
      html5: true,
      preload: true,
      format: ["webm", "mp3"],
      pool: 2,
      onload: () => console.log("background loaded"),
      onloaderror: (id, error) => console.error("background load failed", id, error),
      onunlock: () => console.log("audio unlocked"),
    },
  });
}

/**
 * 2. Параллельная загрузка списка через soundManager.loadList().
 * Каждый элемент имеет тот же SoundLoadConfig, что и load().
 */
function loadSoundList() {
  return soundManager.loadList([
    {
      name: "click",
      src: "/sounds/click.wav",
      category: SoundCategory.sfx,
      volume: 0.7,
    },
    {
      name: "win-intro",
      src: "/sounds/win-intro.mp3",
      category: SoundCategory.sfx,
      fade: {in: 100, out: 150},
    },
    {
      name: "win-coins",
      src: "/sounds/win-coins.mp3",
      category: SoundCategory.sfx,
    },
  ]);
}

/**
 * 3. Подключение SoundLoader к общему Loader.
 * Вызовите регистрацию один раз до загрузки игрового preload manifest.
 * Ключ "sound" должен совпадать с subtype объектов в preload.js.
 */
function registerSoundLoader() {
  Loader.registerManager(soundLoadersManager, "sound");
}

/**
 * 4. Загрузка звуков общим Loader через soundLoadersManager.
 * Обычно Scene сама передаёт содержимое preload.js в Loader; функция показывает тот же путь напрямую.
 *
 * Формат constants/json/<game>/preload.js:
 *
 * module.exports = [
 *   {
 *     subtype: "sound",
 *     type: "sound",
 *     name: "background",
 *     src: ["/sounds/background.webm", "/sounds/background.mp3"],
 *     category: "music",
 *     volume: 0.8,
 *     fade: {in: 1000, out: 500},
 *     options: {html5: true, format: ["webm", "mp3"]},
 *   },
 *   {
 *     subtype: "sound",
 *     type: "sound",
 *     name: "click",
 *     path: "/sounds/",
 *     fileName: "click.wav",
 *     category: "sfx",
 *   },
 * ];
 *
 * `src` поддерживает строку и массив. Вместо `src` можно передать `path + fileName`.
 * Остальные поля совпадают с SoundLoadConfig.
 */
function loadSoundPreload(preload) {
  registerSoundLoader();
  return Loader.load(preload);
}

/**
 * Параметры одного запуска через play() и playTracked().
 *
 * @typedef {object} SoundPlayOptions
 * @property {boolean} [loop=false] Повторять конкретный instance до явной остановки.
 * @property {number} [volume=1] Локальный множитель громкости instance от 0 до 1.
 * @property {number} [rate=1] Скорость воспроизведения.
 * @property {string} [sprite] Имя фрагмента из load options.sprite.
 * @property {boolean} [stopPrevious] Остановить предыдущие звуки той же категории перед запуском.
 * По умолчанию используется category.singleInstance: true для music и false для sfx.
 * @property {number} [fadeIn] Переопределить fade-in этого запуска в миллисекундах.
 */

/**
 * 5. Обычный запуск через play().
 * Метод синхронно возвращает SoundInstance или null, если звук сейчас не запущен.
 * SoundInstance позволяет менять volume, loop и rate, а также вызывать pause(), resume() и stop().
 */
function playBackground() {
  return soundManager.play("background", {
    loop: true,
    volume: 0.9,
    rate: 1,
    stopPrevious: true,
    fadeIn: 1200,
  });
}

/**
 * 6. Отслеживаемый запуск через playTracked().
 * Возвращаемый handle содержит instance, status, promise, stop() и cancel().
 * Promise завершается результатом `{status, instance, error}`.
 * ended означает естественный конец, stopped — вызов stop(), cancelled — вызов cancel() или отмену controller-ом,
 * skipped — пропущенный запуск, error — ошибку загрузки/старта.
 */
function playTrackedClick() {
  const playback = soundManager.playTracked("click", {
    volume: 0.8,
    rate: 1.1,
    fadeIn: 50,
  });

  playback.promise.then(result => {
    if (result.status === SoundPlaybackStatus.ended) console.log("click completed");
    if (result.status === SoundPlaybackStatus.error) console.error("click failed", result.error);
  });

  return playback;
}

/**
 * Настройка звука, активируемого producer event или game event.
 *
 * @typedef {object} SoundEventConfig
 * @property {{topic: string, type: string}|string} event Для registerEventSounds это `{topic, type}`,
 * для registerGameEventSounds — строковый type игрового события.
 * @property {string} [name] Имя единственного звука. Используется вместо sounds.
 * @property {Array<string|{name: string, options?: SoundPlayOptions}>} [sounds] Список звуков.
 * @property {SoundPlayOptions} [options] Общие play options для всех sounds; options конкретного элемента имеют приоритет.
 * @property {"single"|"random"|"parallel"|"sequence"} [mode] Способ запуска sounds.
 * Для списка из нескольких звуков mode обязателен. sequence не поддерживает loop.
 * @property {"restart"|"ignore"|"queue"|"parallel"} [retrigger="restart"] Поведение при повторном событии:
 * restart останавливает текущий run, ignore пропускает событие, queue ставит его в очередь,
 * parallel разрешает одновременные runs.
 * @property {Function} [filter] Фильтр `(data, producerEvent) => boolean`; false отменяет запуск.
 */

/**
 * 7. Активация звуков обычными producer events.
 * registerEventSounds() возвращает cleanup-функцию: она удаляет только эти настройки и останавливает их runs.
 */
function registerProducerSounds() {
  return soundManager.registerEventSounds([
    {
      event: {topic: "ui", type: "click"},
      name: "click",
      options: {volume: 0.7},
      retrigger: SoundEventRetrigger.parallel,
    },
    {
      event: {topic: "round", type: "win"},
      sounds: [
        "win-intro",
        {
          name: "win-coins",
          options: {volume: 0.8, rate: 1.1},
        },
      ],
      mode: SoundEventMode.sequence,
      retrigger: SoundEventRetrigger.queue,
      filter: data => data.amount > 0,
    },
  ]);
}

/**
 * Producer event запускает подходящую регистрацию синхронно во время доставки события.
 */
function triggerProducerSounds() {
  baseProducer.send({topic: "ui", type: "click"});
  baseProducer.send({topic: "round", type: "win", data: {amount: 100}});
}

/**
 * 8. Активация звуков событиями конкретной игры.
 * gameName должен совпадать с именем Scene, которое GameEventBridge добавляет в producer event.
 * event — это type исходного события game eventBus.
 */
function registerGameSounds(gameName) {
  return soundManager.registerGameEventSounds(gameName, [
    {
      event: "trigger-swipe",
      name: "click",
      retrigger: SoundEventRetrigger.parallel,
      filter: data => data.direction !== undefined,
    },
    {
      event: "win",
      sounds: ["win-intro", "win-coins"],
      mode: SoundEventMode.sequence,
      retrigger: SoundEventRetrigger.restart,
      options: {volume: 0.9},
    },
  ]);
}

/**
 * GameEventBridge автоматически преобразует dispatch в producer event topic="game", type="event".
 * Поля события кроме type передаются в filter как data.
 */
function triggerGameSounds(game) {
  game.eventBus.dispatch({type: "trigger-swipe", direction: "left"});
  game.eventBus.dispatch({type: "win", data: {score: 1500}});
}

/**
 * 9. Полный ручной путь: дождаться загрузки, зарегистрировать активации и вернуть cleanup.
 * В React вызовите setupSoundFlow() внутри effect и вызовите полученный cleanup при unmount.
 */
async function setupSoundFlow(gameName) {
  await loadSoundList();

  const unregisterProducerSounds = registerProducerSounds();
  const unregisterGameSounds = registerGameSounds(gameName);

  return () => {
    unregisterProducerSounds();
    unregisterGameSounds();
  };
}

export {
  loadSingleSound,
  loadSoundList,
  loadSoundPreload,
  playBackground,
  playTrackedClick,
  registerGameSounds,
  registerProducerSounds,
  registerSoundLoader,
  setupSoundFlow,
  triggerGameSounds,
  triggerProducerSounds,
};
