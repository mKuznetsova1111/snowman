import Sentry from "./sdk";
import {
  DEFAULT_REDUX_FIELDS,
  DEFAULT_SANITIZE_KEYS,
  MAX_ACTIONS,
  MAX_ARRAY,
  MAX_DEPTH,
  MAX_STATE_BYTES,
} from "./defaults";

let getState = null;
let reduxFields = DEFAULT_REDUX_FIELDS;
let sanitizeKeys = DEFAULT_SANITIZE_KEYS.map(k => k.toLowerCase());
let data = {};
const actions = [];

export function configureContext(options = {}) {
  if (options.store?.getState) getState = () => options.store.getState();
  if (options.reduxFields !== undefined) reduxFields = options.reduxFields;
  if (options.sanitizeKeys) sanitizeKeys = options.sanitizeKeys.map(k => String(k).toLowerCase());
  if (options.data) data = sanitize(options.data, 0);
}

export function trackAction(name, data) {
  const entry = {name, at: Date.now(), data: data != null ? sanitize(data, 0) : undefined};
  actions.push(entry);
  while (actions.length > MAX_ACTIONS) actions.shift();

  Sentry.addBreadcrumb({category: "app.action", message: name, level: "info", data: entry.data});
}

export function createSentryReduxMiddleware() {
  return () => next => action => {
    trackAction(action?.type ?? "unknown");
    return next(action);
  };
}

export function getContext() {
  const ctx = {
    route: typeof window !== "undefined" ? window.location.pathname + window.location.search : undefined,
    actions: actions.slice(-MAX_ACTIONS),
    data,
  };

  if (getState) {
    try {
      ctx.redux = pickRedux(getState());
    } catch {
      ctx.redux = {error: "getState failed"};
    }
  }

  return ctx;
}

function pickRedux(state) {
  if (reduxFields === true) return limit(sanitize(state, 0));
  if (!Array.isArray(reduxFields) || !reduxFields.length) return undefined;

  const out = {};
  for (const path of reduxFields) {
    const value = getPath(state, path);
    if (value !== undefined) setPath(out, path, value);
  }
  return limit(sanitize(out, 0));
}

function getPath(obj, path) {
  return String(path)
    .split(".")
    .reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
}

function setPath(target, path, value) {
  const parts = String(path).split(".");
  let cur = target;
  for (let i = 0; i < parts.length - 1; i++) {
    if (cur[parts[i]] == null || typeof cur[parts[i]] !== "object") cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

function sensitive(key) {
  const lower = String(key).toLowerCase();
  return sanitizeKeys.some(s => lower.includes(s));
}

function sanitize(value, depth) {
  if (value == null) return value;
  if (depth >= MAX_DEPTH) return "[MaxDepth]";
  if (typeof value === "string") return value.length > 200 ? `${value.slice(0, 200)}…` : value;
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (Array.isArray(value)) return value.slice(0, MAX_ARRAY).map(v => sanitize(v, depth + 1));
  if (typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value).slice(0, 40)) {
      out[key] = sensitive(key) ? "[Filtered]" : sanitize(value[key], depth + 1);
    }
    return out;
  }
  return String(value);
}

function limit(value) {
  try {
    const json = JSON.stringify(value);
    if (json.length <= MAX_STATE_BYTES) return value;
    return {_truncated: true, preview: json.slice(0, MAX_STATE_BYTES)};
  } catch {
    return {error: "serialize failed"};
  }
}
