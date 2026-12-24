import {BaseLoader} from "../BaseLoader";

/**
 * {
 *       subtype: "base",
 *       type: "json",
 *       name: "someName", - name for getting from AssetsManager
 *       url: "/data/data.json"
 * }
 */
class JSONLoader extends BaseLoader {
  load(settings) {
    const url = this.manager.resolveURL(settings.url);
    const key = super.load(url);

    return loadJSON(url).then(
      data => this.onLoad(settings, settings.optional && !data ? {} : data, key),
      error => (settings.optional ? this.onLoad(settings, {}, key) : this.onError(key, ...arguments)),
    );
  }
}

export {JSONLoader};

function loadJSON(path) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== XMLHttpRequest.DONE) return;
      if (xhr.status !== 200) {
        reject(xhr);
        return;
      }

      try {
        resolve(JSON.parse(xhr.responseText));
      } catch (error) {
        reject(error);
      }
    };
    xhr.open("GET", path, true);
    xhr.send();
  });
}
