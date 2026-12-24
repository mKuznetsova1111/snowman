function degreesToRadians(degrees) {
  return degrees * (Math.PI / 180);
}

function radiansToDegrees(radians) {
  return radians * (180 / Math.PI);
}

function normalizeDegrees(value) {
  value = value % 360;

  if (value < 0) value += 360;

  return value;
}

function toRad(degrees) {
  return (degrees * Math.PI) / 180;
}

function getDegreesDistance(first, second) {
  const difference = Math.abs(normalizeDegrees(first) - normalizeDegrees(second));
  return Math.min(difference, 360 - difference);
}

export {toRad, degreesToRadians, radiansToDegrees, normalizeDegrees, getDegreesDistance};
