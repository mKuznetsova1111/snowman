import {BaseLoader} from "@/utils/ps/scene/src/loader/plugins/BaseLoader";
import {soundManager} from "../../SoundManager";
import {Errors} from "../../constants/errors";

/**
 * {
 *   type: "sound",
 *   name: "background",
 *   src: "sounds/background.mp3",
 *   category: "music",
 *   volume: 0.8,
 *   fade: {in: 1000, out: 500},
 *   options: {html5: true}
 * }
 */
class SoundLoader extends BaseLoader {
  static sysName = "SoundLoader";

  load(settings) {
    const {name, category, volume, fade, options = {}} = settings;
    const sources = this.getSources(settings);
    const key = super.load(sources[0]);
    const resolvedSources = sources.map(source => this.manager.resolveURL(source));

    return soundManager
      .load({name, src: resolvedSources, category, volume, fade, options})
      .then(sound => this.onLoad(settings, sound, key))
      .catch(error => {
        try {
          this.onError(key, settings, error);
        } catch (callbackError) {
          console.error(Errors.loaderErrorCallbackFailed, callbackError);
        }
      });
  }

  getSources({src, path = "", fileName = ""}) {
    const sources = src ?? `${path}${fileName}`;
    return Array.isArray(sources) ? sources : [sources];
  }
}

export {SoundLoader};
