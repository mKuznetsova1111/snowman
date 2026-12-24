export const DEFAULT_IGNORE_LIST = [
  "window.handleMobileMessage is not a function",
  "ResizeObserver loop",
  "ChunkLoadError",
  "Loading chunk",
  "AbortError",
  "NotAllowedError",
  "The play() request was interrupted",
  "InvalidStateError",
];

export const DEFAULT_DENY_URLS = [/extensions\//i, /^chrome-extension:\/\//i, /^moz-extension:\/\//i];

export const DEFAULT_BREADCRUMBS = {
  console: false,
  dom: false,
  fetch: true,
  xhr: true,
  history: true,
};

export const DEFAULT_INIT = {
  tracesSampleRate: 0,
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 0,
  maxBreadcrumbs: 30,
  sendDefaultPii: false,
  enableLogs: true,
};

export const DEFAULT_SANITIZE_KEYS = [
  "password",
  "token",
  "access_token",
  "refresh_token",
  "authorization",
  "cookie",
  "secret",
  "apiKey",
  "api_key",
];

/** dot-path полей redux в context; initSentry({ context: {reduxFields} }) */
export const DEFAULT_REDUX_FIELDS = ["application.profile", "application.state", "application.previousStates"];

export const MAX_ACTIONS = 20;
export const MAX_STATE_BYTES = 6000;
export const MAX_DEPTH = 4;
export const MAX_ARRAY = 10;
