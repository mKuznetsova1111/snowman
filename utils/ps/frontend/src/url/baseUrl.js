import {PreloadableURL} from "@PS/frontend";

const USE_PRELOADABLE_URL = false;

/**
 * @param {string} args
 * @return {string}
 */
function join(...args) {
  const SLASH = "/";
  return args.reduce(
    /**
     * @param {string} acc
     * @param {string} part
     * @return {string}
     */
    (acc, part) => {
      if (URL.canParse(part)) return part;
      const isEnds = acc.endsWith(SLASH);
      const isStarts = part.startsWith(SLASH);
      if (isEnds && isStarts) return acc + part.substring(1);
      if (acc && part && !isEnds && !isStarts) return acc + SLASH + part;
      return acc + part;
    },
  );
}

/**
 * @param {string=""} directory
 * @param {string=} assetPrefix
 * @return {(function(url:string, directory=): (string|PreloadableURL|null))|*}
 */
function baseUrlFactory(directory = "", assetPrefix = process.env.ASSETS_PREFIX ?? "") {
  return (
    /**
     * @param {string|null} url
     * @return {string|PreloadableURL|null}
     */
    url => {
      if (!url || url instanceof PreloadableURL) return url;

      const resolved = URL.canParse(url) ? url : join(assetPrefix, directory, url);
      if (USE_PRELOADABLE_URL) {
        return PreloadableURL.get(resolved);
      }
      return resolved;
    }
  );
}

const baseUrl = baseUrlFactory("");
const cdn = baseUrlFactory("", process.env.CDN);
const image = baseUrlFactory("/images");
const video = baseUrlFactory("/videos");
const sounds = baseUrlFactory("/sounds");

export {baseUrl, image, cdn, sounds, video};
