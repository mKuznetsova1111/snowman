import Sentry from "./sdk";
import {getContext} from "./context";
import {sentryDebug} from "./debug";

function toError(value) {
  if (value instanceof Error) return value;
  if (value == null) return new Error("unknown");
  if (typeof value === "string") return new Error(value);
  try {
    return new Error(JSON.stringify(value));
  } catch {
    return new Error(String(value));
  }
}

function applyContext(scope, channel, meta = {}) {
  const ctx = getContext();
  scope.setTag("channel", channel);
  if (meta.feature) scope.setTag("feature", meta.feature);
  if (meta.action) scope.setTag("action", meta.action);
  if (ctx.route) scope.setTag("route", ctx.route);
  scope.setContext("sentry_runtime", {...(meta.extra || {}), route: ctx.route, lastActions: ctx.actions});
  Object.entries(ctx.data).forEach(([name, value]) => scope.setContext(name, value));
  if (ctx.redux) scope.setContext("redux", {state: ctx.redux});
}

export function captureCrash(error, meta = {}) {
  const err = toError(error);
  const level = meta.priority === "fatal" || meta.level === "fatal" ? "fatal" : "error";
  return Sentry.withScope(scope => {
    scope.setLevel(level);
    scope.setTag("crash", "true");
    applyContext(scope, "issue", meta);
    const eventId = Sentry.captureException(err);
    sentryDebug("captureCrash", {eventId, error: err, meta});
    return eventId;
  });
}

export function captureWarning(errorOrMessage, meta = {}) {
  const isStr = typeof errorOrMessage === "string";
  const err = isStr ? null : toError(errorOrMessage);
  const message = isStr ? errorOrMessage : err.message;
  return Sentry.withScope(scope => {
    scope.setLevel("warning");
    scope.setTag("crash", "false");
    applyContext(scope, "warning", meta);
    const eventId = err ? Sentry.captureException(err) : Sentry.captureMessage(message, "warning");
    sentryDebug("captureWarning", {eventId, error: err, message, meta});
    return eventId;
  });
}

export function sentryLog(message, meta = {}) {
  const level = meta.level ?? "info";
  const err = meta.error != null ? toError(meta.error) : null;
  const ctx = getContext();
  const attrs = {
    channel: "log",
    feature: meta.feature,
    action: meta.action,
    route: ctx.route,
    ...(err ? {"error.name": err.name, "error.message": err.message, "error.stack": err.stack} : {}),
    "context.actions": JSON.stringify(ctx.actions),
    "context.redux": ctx.redux ? JSON.stringify(ctx.redux) : undefined,
    "context.data": JSON.stringify(ctx.data),
    ...flat(meta.extra),
  };

  const logger = Sentry.logger;
  sentryDebug("отправка лога", {message, level, attrs});
  if (logger && typeof logger[level] === "function") logger[level](String(message), attrs);
  else if (logger?.info) logger.info(String(message), attrs);
  else {
    Sentry.withScope(scope => {
      scope.setLevel("info");
      applyContext(scope, "log", meta);
      scope.setExtra("log", attrs);
      Sentry.captureMessage(String(message), "info");
    });
  }
}

export function captureRejectedThunk(action, meta = {}) {
  const type = action?.type ?? "unknown/rejected";
  const payload = action?.payload;
  const code = payload?.code ?? payload?.response?.status ?? payload?.status;
  const apiError = payload?.error ?? payload?.response?.data?.error ?? payload?.message;
  sentryLog(`redux.reject ${type}`, {
    level: code >= 500 ? "warn" : "info",
    error: payload instanceof Error ? payload : toError(apiError || type),
    feature: meta.feature ?? "api",
    action: type,
    extra: {http_status: code, ...meta.extra},
  });
  sentryDebug("redux rejected", {action, meta});
}

export function capturePromiseReject(reason, meta = {}) {
  const err = toError(reason);
  sentryLog(meta.message ?? `promise.reject: ${err.message}`, {
    level: meta.level ?? "info",
    error: err,
    feature: meta.feature ?? "promise",
    action: meta.action ?? "rejection",
    extra: meta.extra,
  });
  sentryDebug("promise rejected", {reason, meta});
}

/** Необработанный reject ломает async-сценарий — критический Issue. */
export function bindUnhandledRejectionAsCrash() {
  if (typeof window === "undefined" || window.__sentryUnhandledRejectionBound) return;
  window.__sentryUnhandledRejectionBound = true;
  window.addEventListener("unhandledrejection", event => {
    sentryDebug("unhandled rejection", {reason: event.reason});
    captureCrash(event.reason, {
      feature: "promise",
      action: "unhandledrejection",
      priority: "fatal",
    });
  });
}

function flat(extra) {
  if (!extra || typeof extra !== "object") return {};
  const out = {};
  for (const [k, v] of Object.entries(extra)) {
    if (v == null) continue;
    if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") out[k] = v;
    else {
      try {
        out[k] = JSON.stringify(v).slice(0, 500);
      } catch {
        out[k] = String(v);
      }
    }
  }
  return out;
}
