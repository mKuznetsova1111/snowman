export function findGetParameter(parameterName) {
  const {location} = global;
  if (!location) return;

  return new URLSearchParams(location.search).get(parameterName);
}

export function setUrlParam(key, value) {
  const url = new URL(window.location.href);
  url.searchParams.set(key, value);
  history.replaceState({}, "", url);
}
