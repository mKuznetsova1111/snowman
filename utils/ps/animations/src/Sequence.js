import {isPosition} from "./utils/isPosition";
import {resolvePosition} from "./utils/resolvePosition";

/**
 * Хранит декларативный список animation steps и компилирует его в timeline.
 */
class Sequence {
  steps = [];

  /**
   * Добавляет step в sequence.
   */
  to(name, propsOrPosition = {}, position) {
    let props = propsOrPosition;

    if (isPosition(propsOrPosition) && position === undefined) {
      props = {};
      position = propsOrPosition;
    }

    this.steps.push({
      name,
      props,
      position,
    });

    return this;
  }

  /**
   * Компилирует steps в timeline items с start/end/duration.
   */
  compile(labels, context = {}) {
    let timelineEnd = 0;
    let previous = null;

    return this.steps.map((step, index) => {
      const {name, position} = step;
      const registration = labels.get(name);

      if (!registration) throw new Error(`Animation label "${name}" is not registered`);

      const mergedProps = {
        ...registration.props,
        ...step.props,
      };
      const {onComplete, ...props} = mergedProps;
      const clip = registration.label.create(props, context, name);

      const start = resolvePosition({
        position,
        previous,
        timelineEnd,
      });
      const end = start + clip.duration;
      const item = {
        stepId: `${name}:${index}`,
        index,
        name,
        labelId: clip.labelId,
        position,
        start,
        end,
        duration: clip.duration,
        props: clip.props,
        onComplete,
        native: clip.native,
        clip,
      };

      previous = item;
      timelineEnd = Math.max(timelineEnd, end);

      return item;
    });
  }
}

export {Sequence};
