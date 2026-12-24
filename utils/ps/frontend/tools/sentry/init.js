import Sentry from "./sdk";
import {DEFAULT_BREADCRUMBS, DEFAULT_DENY_URLS, DEFAULT_IGNORE_LIST, DEFAULT_INIT} from "./defaults";
import {configureContext, getContext} from "./context";
import {sentryDebug} from "./debug";
import {bindUnhandledRejectionAsCrash, sentryLog} from "./report";

let ready = false;

export function initSentry(options = {}) {
  if (ready || options.enabled === false) return ready;

  const dsn = options.dsn ?? process.env.SENTRY_DSN;
  if (!dsn) {
    sentryDebug("инициализация пропущена: нет SENTRY_DSN");
    return false;
  }

  const context = options.context ?? {};
  configureContext(context);

  Sentry.init({
    ...DEFAULT_INIT,
    dsn,
    release: options.release ?? process.env.BUILD_ID,
    environment: options.environment ?? (typeof window !== "undefined" ? window.location.host : undefined),
    debug: options.debug ?? false,
    denyUrls: options.denyUrls ?? DEFAULT_DENY_URLS,
    integrations: defaults => [
      ...defaults.filter(i => i.name !== "Breadcrumbs" && i.name !== "GlobalHandlers"),
      Sentry.globalHandlersIntegration({onerror: true, onunhandledrejection: false}),
      Sentry.breadcrumbsIntegration({...DEFAULT_BREADCRUMBS, ...options.breadcrumbs}),
    ],
    beforeSend: (event, hint) => {
      const message = event.exception?.values?.[0]?.value ?? event.message ?? "";
      if ((options.ignoreList ?? DEFAULT_IGNORE_LIST).some(t => message.includes(t))) {
        sentryDebug("событие отфильтровано", {message});
        return null;
      }
      if (
        !event.exception &&
        (event.level === "info" || event.level === "debug" || event.level === "log") &&
        event.tags?.channel !== "log"
      )
        return null;

      const ctx = getContext();
      const isUnhandledException = Boolean(event.exception) && !event.tags?.channel;

      if (isUnhandledException) {
        event.level = "fatal";
      }

      event.tags = {
        ...event.tags,
        route: ctx.route,
        channel: event.tags?.channel ?? (event.level === "warning" ? "warning" : "issue"),
        crash: event.tags?.crash ?? (event.level === "warning" ? "false" : "true"),
      };
      if (isUnhandledException) event.tags.priority = "fatal";
      event.contexts = {
        ...event.contexts,
        sentry_runtime: {...event.contexts?.sentry_runtime, route: ctx.route, lastActions: ctx.actions},
        redux: ctx.redux ? {state: ctx.redux} : undefined,
      };

      sentryDebug("отправка события", {
        eventId: event.event_id,
        channel: event.tags.channel,
        level: event.level,
        message,
        route: ctx.route,
        event,
      });

      return options.beforeSend ? options.beforeSend(event, hint) : event;
    },
  });

  bindUnhandledRejectionAsCrash();
  if (context.user) Sentry.setUser(context.user);
  if (context.tags) Object.entries(context.tags).forEach(([k, v]) => v != null && Sentry.setTag(k, String(v)));
  Object.entries(getContext().data).forEach(([name, value]) => Sentry.setContext(name, value));

  ready = true;
  sentryDebug("инициализирован", {
    release: options.release ?? process.env.BUILD_ID,
    environment: options.environment ?? (typeof window !== "undefined" ? window.location.host : undefined),
  });
  return true;
}

export function setSentryUser(user) {
  Sentry.setUser(user ?? null);
}

export function setSentryTag(key, value) {
  if (value != null) Sentry.setTag(key, String(value));
}

export {Sentry};
