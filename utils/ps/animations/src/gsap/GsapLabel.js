import {Label} from "../Label";
import {gsap} from "gsap";

/**
 * Label для GSAP animations. Может использоваться напрямую через target/vars
 * или как базовый класс для кастомных build().
 */
class GsapLabel extends Label {
  /**
   * Создаёт GSAP label с props по умолчанию.
   */
  constructor({props = {}} = {}) {
    super({
      props,
    });
  }

  /**
   * Создаёт GSAP clip и ставит native tween/timeline на начальный кадр.
   */
  create(callProps = {}, context = {}, labelId = null) {
    const clip = super.create(callProps, context, labelId);
    clip.native.pause(0);
    return clip;
  }

  /**
   * Создаёт GSAP tween по стандартным параметрам.
   */
  build({target, targets = target, method = "to", vars = null, fromVars = null, toVars = null, ...tweenVars}) {
    if (!targets) throw new Error("GsapLabel requires target or targets");

    const params = vars ?? tweenVars;

    switch (method) {
      case "to":
        return gsap.to(targets, params);
      case "from":
        return gsap.from(targets, params);
      case "fromTo":
        return gsap.fromTo(targets, fromVars ?? {}, toVars ?? params);
      case "set":
        return gsap.set(targets, params);
      default:
        return gsap.to(targets, params);
    }
  }

  /**
   * Возвращает длительность GSAP animation.
   */
  getDuration({native}) {
    return native.totalDuration();
  }

  /**
   * Запускает GSAP animation и вызывает onComplete после завершения.
   */
  start({native, onComplete}) {
    native.eventCallback("onComplete", onComplete);
    native.play(0);
  }

  /**
   * Останавливает и убивает GSAP animation.
   */
  stop({native}) {
    native.pause(0);
    native.kill();
  }
}

export {GsapLabel};
