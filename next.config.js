const withBundleAnalyzer = require("@next/bundle-analyzer")({
  enabled: process.env.ANALYZE === "true",
});
const env = process.env.NODE_ENV;
const dev = env !== "production";

const path = require("path");

const basePath = "";
const assetPrefix = dev ? "/" : `${basePath}/`;

const isProduction = process.env.NODE_ENV === "production";
const isObfuscate = isProduction;
const hasSentryDsn = Boolean(process.env.SENTRY_DSN);

const createNextJsObfuscator = require("nextjs-obfuscator");
const withNextJsObfuscator = createNextJsObfuscator(
  {disableConsoleOutput: false},
  {
    patterns: ["./(components|utils|controllers)/*.(js|jsx|ts|tsx)"],

    log: true,
  },
);

function filterSassSpamWarnings() {
  const originalWarn = console.warn;
  console.warn = (...args) => {
    if (args.some(arg => typeof arg === "string" && arg.includes("SassWarning"))) return;
    originalWarn(...args);
  };
}

// filterSassSpamWarnings();

module.exports = (isObfuscate ? withNextJsObfuscator : config => config)(
  withBundleAnalyzer({
    allowedDevOrigins: ["pc*.dev.*.ru", "192.168.*.*", "127.*.*.*"],
    logging: {
      browserToTerminal: false,
    },
    output: dev ? undefined : "export",
    env: {
      ASSETS_PREFIX: assetPrefix,
      NEXT_PUBLIC_BUILD_DATE: new Date().toISOString(),
      BUILD_ID: process.env.BUILD_ID || Date.now().toString(36),
      SENTRY_DSN: process.env.SENTRY_DSN,
      DEV: process.env.DEV,
      DEV_HUD: process.env.DEV_HUD,
    },
    basePath,
    assetPrefix,
    productionBrowserSourceMaps: !isProduction,
    turbopack: {
      resolveAlias: hasSentryDsn ? {} : {"@sentry/browser": "./utils/ps/frontend/tools/sentry/emptySentry.js"},
      rules: {
        "*.svg": {
          loaders: [
            {
              loader: "@svgr/webpack",
              options: {
                icon: true,
              },
            },
          ],
          as: "*.js",
        },
        "*.html": {
          loaders: ["raw-loader"],
          as: "*.js",
        },
      },
    },
    webpack: config => {
      config.module.rules.push({test: /\.html$/i, use: "raw-loader"});
      if (!hasSentryDsn) {
        config.resolve.alias ??= {};
        config.resolve.alias["@sentry/browser"] = path.join(__dirname, "utils/ps/frontend/tools/sentry/emptySentry.js");
      }
      return config;
    },
    sassOptions: {
      logger: console,
      includePaths: [path.join(__dirname, "../"), path.join(__dirname, "styles")],
    },
  }),
);
