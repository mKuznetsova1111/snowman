/**
 * Разделяет классы на те, что нужно мапить через CSS Modules, и остальные.
 *
 * @param {string} [className] - Исходная строка с классами
 * @param {Object} [styles] - Объект CSS модулей
 * @param {string} [match='customButton'] - Подстрока для поиска
 * @returns {string[]} Массив итоговых классов
 */
export const splitClasses = (className, styles, match = "customButton") => {
  if (!className) return [];

  const {matched, other} = className
    .split(" ")
    .filter(Boolean)
    .reduce(
      (result, classes) => {
        if (classes.includes(match)) {
          const mapped = styles?.[classes];
          if (mapped) result.matched.push(mapped);
        } else {
          result.other.push(classes);
        }
        return result;
      },
      {matched: [], other: []},
    );

  return [...matched, ...other];
};
