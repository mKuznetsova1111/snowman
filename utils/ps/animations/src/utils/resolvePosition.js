/**
 * Преобразует position шага в абсолютное время старта.
 * undefined/null - поставить после текущего конца timeline.
 * number - абсолютное время в секундах.
 * "<" - старт предыдущего шага, ">" - конец предыдущего шага.
 * "+=0.2"/"-=0.2" - смещение от текущего конца timeline.
 * "<+=0.2"/"<-=0.2" - смещение от старта предыдущего шага.
 * ">+=0.2"/">-=0.2" - смещение от конца предыдущего шага.
 * Числовая строка приводится через Number(position).
 */
function resolvePosition({position, previous, timelineEnd}) {
  if (position === undefined || position === null) {
    return timelineEnd;
  }

  if (typeof position === "number") {
    return position;
  }

  if (position === "<") {
    return previous?.start ?? 0;
  }

  if (position === ">") {
    return previous?.end ?? 0;
  }

  const relativeMatch = position.match(/^([<>])?([+-]=)(\d*\.?\d+)$/);

  if (relativeMatch) {
    const [, anchor, operator, value] = relativeMatch;

    let base = timelineEnd;

    if (anchor === "<") {
      base = previous?.start ?? 0;
    }

    if (anchor === ">") {
      base = previous?.end ?? 0;
    }

    const offset = Number(value);

    return operator === "+=" ? base + offset : base - offset;
  }

  return Number(position);
}

export {resolvePosition};
