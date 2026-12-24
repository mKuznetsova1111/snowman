import {LoadersManager} from "@/utils/ps/scene/src/loader/plugins/LoadersManager";
import {SoundLoader} from "./SoundLoader";

class SoundLoadersManager extends LoadersManager {
  getLoader(assetData) {
    if (assetData.type === "sound") return SoundLoader;
  }
}

const soundLoadersManager = new SoundLoadersManager();

export {SoundLoadersManager, soundLoadersManager};
