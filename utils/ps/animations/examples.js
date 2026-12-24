import {AnimationController, GsapLabel, SpineLabel} from "./index";

/**
 * Минимальный GSAP пример.
 * register() задаёт имя label-а, а to() добавляет step в sequence.
 */
function playFadeOut(sprite) {
  const animation = new AnimationController({id: "fade-out-example"});

  animation.register("fade-out", new GsapLabel()).to("fade-out", {
    target: sprite,
    alpha: 0,
    duration: 0.2,
    ease: "sine.inOut",
  });

  return animation.play().promise;
}

/**
 * play() возвращает run result: promise, runId, duration, timeline и stop().
 * stop() отменяет только конкретный запуск.
 */
function playAndStop(sprite) {
  const animation = new AnimationController({id: "stop-example"});

  animation.register("fade", new GsapLabel()).to("fade", {
    target: sprite,
    alpha: 0,
    duration: 1,
  });

  const run = animation.play({
    onComplete: ({runId}) => console.log("animation complete", runId),
  });

  setTimeout(() => run.stop(), 300);

  return run.promise;
}

/**
 * Props можно разделять между register() и конкретным step-ом.
 * Базовые props из register() будут объединены с props из to().
 */
function playSharedGsapProps(sprite) {
  const animation = new AnimationController({id: "shared-gsap-props-example"});

  animation
    .register("scale", new GsapLabel(), {
      target: sprite.scale,
      duration: 0.15,
      ease: "back.out(1.7)",
    })
    .to("scale", {
      x: 1.2,
      y: 1.2,
    })
    .to("scale", {
      x: 1,
      y: 1,
    });

  return animation.play().promise;
}

/**
 * GSAP method выбирает способ создания tween-а.
 * Поддерживаются обычные vars, fromVars/toVars для fromTo и set для мгновенного применения.
 */
function playGsapMethods(sprite) {
  const animation = new AnimationController({id: "gsap-methods-example"});

  animation
    .register("set-visible", new GsapLabel())
    .register("appear", new GsapLabel())
    .to("set-visible", {
      method: "set",
      target: sprite,
      alpha: 0,
      visible: true,
    })
    .to("appear", {
      method: "fromTo",
      target: sprite,
      fromVars: {alpha: 0, y: sprite.y + 20},
      toVars: {alpha: 1, y: sprite.y, duration: 0.25, ease: "sine.out"},
    });

  return animation.play().promise;
}

/**
 * Минимальный Spine пример.
 * SpineLabel сам вызывает state.setAnimation() в момент старта step-а.
 */
function playSpineAnimation(spine) {
  const animation = new AnimationController({id: "spine-example"});

  animation.register("show", new SpineLabel()).to("show", {
    spine,
    name: "in",
    timeScale: 1.2,
    mixDuration: 0.2,
    loop: false,
  });

  return animation.play().promise;
}

/**
 * progress завершает step раньше полного Spine клипа.
 * В примере GSAP fade стартует за 0.1 секунды до рассчитанного конца Spine step-а.
 */
function playSpineWithProgressAndFade(spine) {
  const animation = new AnimationController({id: "spine-progress-example"});

  animation
    .register("spine", new SpineLabel())
    .register("fade", new GsapLabel())
    .to("spine", {
      spine,
      name: "animation",
      progress: 0.7,
      timeScale: 1.3,
    })
    .to(
      "fade",
      {
        target: spine,
        alpha: 0,
        duration: 0.2,
      },
      ">-=0.1",
    );

  return animation.play().promise;
}

/**
 * Варианты position для to().
 * Без position step стартует после текущего конца timeline.
 * number задаёт абсолютное время старта в секундах.
 * "<" привязывает старт к старту предыдущего step-а.
 * ">" привязывает старт к концу предыдущего step-а.
 * "+=0.2" и "-=0.2" сдвигают старт от текущего конца timeline.
 * "<+=0.2" и "<-=0.2" сдвигают старт от старта предыдущего step-а.
 * ">+=0.2" и ">-=0.2" сдвигают старт от конца предыдущего step-а.
 */
function playPositionExamples(first, second, third) {
  const animation = new AnimationController({id: "positions-example"});

  animation
    .register("move", new GsapLabel(), {duration: 0.3, ease: "sine.inOut"})
    .to("move", {target: first, x: 100})
    .to("move", {target: second, x: 100}, "<")
    .to("move", {target: third, x: 100}, ">-=0.1")
    .to("move", {target: first, y: 50}, 1.2)
    .to("move", {target: second, y: 50}, "+=0.2");

  return animation.play().promise;
}

/**
 * compile() позволяет посмотреть рассчитанный timeline без запуска анимации.
 */
function inspectTimeline(sprite) {
  const animation = new AnimationController({id: "compile-example"});

  animation
    .register("fade", new GsapLabel())
    .to("fade", {target: sprite, alpha: 0.5, duration: 0.2})
    .to("fade", {target: sprite, alpha: 1, duration: 0.2}, ">+=0.1");

  return animation.compile();
}

/**
 * Для нестандартной анимации можно наследоваться от GsapLabel.
 * prepare() преобразует game-specific данные в props, а build() создаёт native GSAP timeline.
 */
class MoveToPointLabel extends GsapLabel {
  prepare({view, first, second, ...props}) {
    return {
      ...props,
      target: view.position,
      first,
      second,
    };
  }

  build({target, first, second, duration = 0.25}) {
    return gsap
      .timeline()
      .to(target, {duration, ...first})
      .to(target, {duration, ...second});
  }
}

/**
 * Пример использования кастомного label-а.
 */
function playCustomLabel(view) {
  const animation = new AnimationController({id: "custom-label-example"});

  animation.register("move-to-point", new MoveToPointLabel()).to("move-to-point", {
    view,
    first: {x: 10, y: 20, ease: "sine.inOut"},
    second: {x: 20, y: 30, ease: "sine"},
  });

  return animation.play().promise;
}

export {
  inspectTimeline,
  MoveToPointLabel,
  playAndStop,
  playCustomLabel,
  playFadeOut,
  playGsapMethods,
  playPositionExamples,
  playSharedGsapProps,
  playSpineAnimation,
  playSpineWithProgressAndFade,
};
