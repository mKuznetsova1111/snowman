import {wait} from "utils/ps/frontend";

/**
 * Пример использования QueryLoader.
 */

const profile = wait.bind(null, 1000);
const loadSounds = wait.bind(null, 1000);
const getProfileSettings = wait.bind(null, 1000);
const firstUserLoadData = wait.bind(null, 1000);

/**
 * Дерево для загрузки приложения.
 *
 * Схема:
 * 1. Параллельно грузим профиль и настройки.
 * 2. Потом грузим звуки.
 * 3. Потом грузим данные пользователя, если status === "started".
 * 4. При необходимости можно вложить дерево загрузки игры.
 */

/**
 * Пример запуска:
 *
 * await QueryLoader.instance.load("mainLoading", {
 *   query,
 *   onProgress(payload) {
 *     baseConsumers.reduxAction({name: "setLoadingProgress", payload});
 *   },
 *   getContext() {
 *     return loginData; // например: {status: "started"}
 *   },
 *   minDuration: 1.5,
 * });
 */

const query = [
  {
    weight: 0.2,
    parallel: [
      {
        action: profile,
      },
      {
        action: getProfileSettings,
      },
    ],
  },
  {
    action: loadSounds,
    weight: 0.3,
  },
  {
    action: firstUserLoadData,
    weight: 0.25,
    enabledFn: ({status}) => status === "started",
  },
  /**
   * Пример вложенного дерева загрузки игры.
   * Раскомментируй, если нужно запускать его как часть main loading.
   */
  // {
  //   query: gameLoadingQuery,
  //   weight: 0.25,
  //   enabledFn: ({status}) => status === "started",
  // },
];

/**
 * Пример отдельного дерева для загрузки игры:
 *
 * export const gameLoadingQuery = [
  {
    action() {
      scenesManager.add(Pinball.name, getLoadData({needsLoad: false}));
    },
    weight: 0,
  },
  {
    action: getLibsPromise,
    weight: 0.3,
  },
  {
    action: getWrapperPromise,
    weight: 0.2,
  },
  {
    async action({onProgress}) {
      const updateProgress = event => onProgress(event.data.progress);
      scenesManager.updateScene(Pinball.name, {onProgress: updateProgress});
      const promise = scenesManager.addStatePromise(Pinball.name, Pinball.preloadState);
      await scenesManager.load(Pinball.name);
      await promise;
    },
    weight: 0.5,
  },
 * ];
 *
 * Отдельный запуск:
 * QueryLoader.instance.load("gameLoading", {
 *   query: gameLoadingQuery,
 * });
 */
