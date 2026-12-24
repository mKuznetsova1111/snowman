import React from "react";
import {baseConsumers, baseProducer} from "@PS/core";
import {isChunkLoadError, reportNextLoadError} from "@PS/frontend";
import {captureCrash} from "@PS/frontend/tools/sentry";
import styles from "./ErrorBoundary.module.scss";

const MAX_PENDING_ERRORS = 20;
const MAX_ERROR_LOG_LENGTH = 20000;

class ErrorBoundary extends React.Component {
  state = {
    hasError: false,
  };

  gamerId = null;

  pendingErrors = [];

  consumer = null;

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message ?? String(error),
      errorStack: error?.stack ?? "",
    };
  }

  componentDidCatch(error, errorInfo) {
    if (isChunkLoadError(error)) {
      reportNextLoadError(error);
      return;
    }

    captureCrash(error, {
      feature: "react",
      action: "boundary",
      priority: "fatal",
      extra: {componentStack: errorInfo?.componentStack},
    });

    this.sendError({
      type: error?.name ?? "react.error",
      log: [serializeError(error), errorInfo?.componentStack].filter(Boolean).join("\n"),
    });
  }

  printError = () => {
    const text = `[ErrorBoundary] ${this.state.errorMessage}\n${this.state.errorStack}`;
    setTimeout(() => {
      throw new Error(text);
    }, 0);
  };

  componentDidMount() {
    if (this.state.hasError) this.printError();
    this.consumer = baseProducer.getConsumer();
    this.consumer.subscribe({
      topic: "redux",
      type: "requests/user/auth/fulfilled",
      callback: "handleAuthFulfilled",
      context: this,
    });

    global.addEventListener("error", this.handleWindowError, true);
    global.addEventListener("unhandledrejection", this.handleUnhandledRejection);
  }

  componentWillUnmount() {
    this.consumer?.destroy();
    global.removeEventListener("error", this.handleWindowError, true);
    global.removeEventListener("unhandledrejection", this.handleUnhandledRejection);
  }

  handleAuthFulfilled = ({data}) => {
    const gamerId = data?.meta?.arg?.user_id;
    if (gamerId === null || gamerId === undefined || gamerId === "") return;

    this.gamerId = gamerId;
    this.pendingErrors.splice(0).forEach(error => this.sendError(error));
  };

  handleWindowError = event => {
    const source = getErrorSource(event);
    if (isChunkLoadError(event.error) || source.includes("/_next/")) return;

    this.sendError({
      type: event.error?.name ?? "window.error",
      log: [serializeError(event.error ?? event.message), source].filter(Boolean).join("\n"),
    });
  };

  handleUnhandledRejection = event => {
    if (isChunkLoadError(event.reason)) return;

    this.sendError({
      type: event.reason?.name ?? "unhandledrejection",
      log: serializeError(event.reason),
    });
  };

  sendError = error => {
    if (this.gamerId === null || this.gamerId === undefined || this.gamerId === "") {
      this.pendingErrors.push(error);
      if (this.pendingErrors.length > MAX_PENDING_ERRORS) this.pendingErrors.shift();
      return;
    }

    try {
      Promise.resolve(
        baseConsumers.reduxThunk({
          name: "sendErrors",
          payload: {
            gamer_id: this.gamerId,
            error_type: error.type,
            device: getDeviceInfo(),
            error_log: error.log.slice(0, MAX_ERROR_LOG_LENGTH),
          },
        }),
      ).catch(() => {});
    } catch {}
  };

  componentDidUpdate() {
    if (this.state.hasError) this.printError();
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className={styles.errorBoundary}>
          <div className={styles.errorBoundary__content}>
            <p className={styles.errorBoundary__eyebrow}>Ошибка приложения</p>
            <h1 className={styles.errorBoundary__title}>Что-то пошло не так</h1>
            <p className={styles.errorBoundary__text}>
              Мы уже получили информацию об ошибке. Попробуйте перезагрузить страницу.
            </p>
            <button type="button" className={styles.errorBoundary__button} onClick={() => window.location.reload()}>
              Перезагрузить страницу
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

function serializeError(error) {
  if (error === null || error === undefined) return "Unknown frontend error";
  if (typeof error === "string") return error;
  if (error.stack) return error.stack;

  try {
    return JSON.stringify(error, Object.getOwnPropertyNames(error)) ?? String(error);
  } catch {
    return String(error);
  }
}

function getErrorSource(event) {
  if (event.filename) return `${event.filename}:${event.lineno ?? 0}:${event.colno ?? 0}`;

  const source = event.target?.src ?? event.target?.href;
  return source ? `Resource: ${source}` : "";
}

function getDeviceInfo() {
  const userAgent = global.navigator?.userAgent ?? "unknown";
  const platform = global.navigator?.platform ?? "unknown";
  const viewport = global.innerWidth && global.innerHeight ? `${global.innerWidth}x${global.innerHeight}` : "unknown";

  return `${userAgent}; platform=${platform}; viewport=${viewport}`;
}

export default ErrorBoundary;
