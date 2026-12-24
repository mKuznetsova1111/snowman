import {isChunkLoadError, reportNextLoadError} from "@PS/frontend";

/**
 * Динамически загружает модуль и сохраняет его в объекте (this).
 *
 * @template T
 * @param {string} name Имя свойства, под которым модуль будет доступен.
 * @param {() => Promise<T>} promise Функция, возвращающая промис с модулем (обычно import()).
 * @returns {Promise<void>} Модуль будет доступен как this[name](PS[name]) после выполнения. */
const MAX_RETRIES = 3;

async function load(name, promise, retryDelay = 500, retriesLeft = MAX_RETRIES) {
  if (this[name]) return this[name];

  try {
    this[name] = await promise();
  } catch (e) {
    if (isChunkLoadError(e)) {
      reportNextLoadError(e);
      throw e;
    }

    if (retriesLeft > 0) {
      console.error(`Load failed for ${name}, retrying`, e);
      await new Promise(res => setTimeout(res, retryDelay));
      return load.call(this, name, promise, retryDelay, retriesLeft - 1);
    }

    throw e;
  }

  global[name] ??= this[name];

  return this[name];
}

export {load};
