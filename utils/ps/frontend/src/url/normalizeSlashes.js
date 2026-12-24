/**
 * Collapses repeated path slashes, keeps protocol `://`.
 * @param {string} url
 * @returns {string}
 */
export function normalizeSlashes(url) {
  if (!url) return url;
  return String(url).replace(/([^:]\/)\/+/g, "$1");
}
