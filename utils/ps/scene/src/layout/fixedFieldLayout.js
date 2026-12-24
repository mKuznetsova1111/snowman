export function normalizePivot(pivot = {}) {
  return {
    x: clamp(pivot.x ?? 0.5),
    y: clamp(pivot.y ?? 0.5),
  };
}

export function getScale({mode, width, height, sceneWidth, sceneHeight}) {
  if (mode === "stretch") return {x: width / sceneWidth, y: height / sceneHeight};

  const scale =
    mode === "cover"
      ? Math.max(width / sceneWidth, height / sceneHeight)
      : Math.min(width / sceneWidth, height / sceneHeight);
  return {x: scale, y: scale};
}

function clamp(value) {
  return Math.max(0, Math.min(1, value));
}
