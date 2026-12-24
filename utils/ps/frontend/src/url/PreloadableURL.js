/**
 * Использование PreloadableURL.get('url')
 * для одинаковых url вернётся один и тот же экземпляр класса, чтобы не загружать один файл несколько раз
 * метод `preload` загрузит переданный url и сохранит результат в objectURL
 * при конвертации в строку вернёт предзагруженный objectURL, или исходную ссылку, если не вызывали preload, или файл ещё не загрузился
 * при конвертации в JSON всегда возвращает исходную ссылку
 */
class PreloadableURL {
  /** @type {Object<string, Promise<[Blob, string]>>} */
  static cache = {};
  /** @type {Object<string,PreloadableURL>} */
  static instances = {};

  static preload(src) {
    if (!PreloadableURL.cache[src]) {
      PreloadableURL.cache[src] = (
        fetch(src)
          .then(response => {
            if (response.status >= 200 && response.status < 300) {
              return response.blob();
            }
            throw new Error(response.statusText);
          })
          .then(blob => ({blob, url: URL.createObjectURL(blob)}))
      );
    }
    return PreloadableURL.cache[src];
  }

  /**
   * @param src
   * @return {PreloadableURL}
   */
  static get(src) {
    if (!PreloadableURL.instances[src]) {
      PreloadableURL.instances[src] = new PreloadableURL(src);
    }

    return PreloadableURL.instances[src];
  }

  /** @type {string} */
  src = "";
  /** @type {string} */
  originalSrc = "";
  /** @type {Blob} */
  blob = null;

  constructor(src) {
    if (PreloadableURL.instances[src]) {
      throw new Error("Use PreloadableURL.get");
    }
    PreloadableURL.instances[src] = this;

    this.originalSrc = src;
    this.src = src;
  }

  async preload() {
    try {
      const {blob, url} = await PreloadableURL.preload(this.src);
      this.blob = blob;
      this.src = url;
    } catch (err) {}
    return this;
  }

  toString() {
    return this.src;
  }

  toJSON() {
    return this.originalSrc;
  }

  type() {
    if (this.blob) {
      return this.blob.type.split("/")[0];
    }
    if (/\.(mp4|ogv|webm)(\?|$)/.test(this.originalSrc)) return "video";
    if (/\.(mp3|wav|oga)(\?|$)/.test(this.originalSrc)) return "audio";
    return "image";
  }

  dispose() {
    URL.revokeObjectURL(this.src);
    this.src = this.originalSrc;
    this.blob = null;
  }
}

export {PreloadableURL}
