function cloneMap(obj, map) {
  return Object.fromEntries(Object.entries(obj).map(([key, value]) => [key, map(value)]));
}

export {cloneMap};
