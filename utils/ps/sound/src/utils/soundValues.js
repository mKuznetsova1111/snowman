const normalizeVolume = value => Math.min(1, Math.max(0, Number(value) || 0));

const normalizeDuration = value => Math.max(0, Number(value) || 0);

const normalizeFade = (fade = {}) => {
  const result = {};
  if (fade.in !== undefined) result.in = normalizeDuration(fade.in);
  if (fade.out !== undefined) result.out = normalizeDuration(fade.out);
  return result;
};

export {normalizeDuration, normalizeFade, normalizeVolume};
