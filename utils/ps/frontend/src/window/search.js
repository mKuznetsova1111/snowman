function getSearch() {
  if (!global.location) return {};
  return new URLSearchParams(global.location.search).entries().reduce((acc, [key, value]) => {
    acc[key] = value;
    return acc;
  }, {});
}

export {getSearch};
