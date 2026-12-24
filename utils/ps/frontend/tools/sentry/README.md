# Sentry

## Быстрый старт

### 1. DSN

`.env.local`:

```env
SENTRY_DSN=https://<key>@<sentry-host>/<project-id>
```

`next.config.js`:

```js
env: {
  SENTRY_DSN: process.env.SENTRY_DSN,
  BUILD_ID: process.env.BUILD_ID || Date.now().toString(36),
}
```

### 2. Redux middleware

`redux/store.js`:

```js
import {createSentryReduxMiddleware} from "@PS/frontend/tools/sentry";

middleware: getDefaultMiddleware => getDefaultMiddleware().concat(reduxBus, createSentryReduxMiddleware()),
```

### 3. Инициализация

`pages/_app.js`:

```js
import store from "@/redux/store";
import {initSentry} from "@PS/frontend/tools/sentry";

const SENTRY_REDUX_FIELDS = ["requests", "errorHandler"];

if (typeof window !== "undefined") {
  initSentry({
    context: {
      store,
      reduxFields: SENTRY_REDUX_FIELDS,
      tags: {app: "250134-games-template"},
    },
  });
}
```

В Sentry попадают только поля из `reduxFields`, а не весь Redux store.

### 4. Пользователь

```js
import {setSentryTag, setSentryUser} from "@PS/frontend/tools/sentry";

setSentryUser({id: String(userId)});
setSentryTag("game", gameName);
```

## Уровни

```js
import {
  captureCrash,
  capturePromiseReject,
  captureRejectedThunk,
  captureWarning,
  sentryLog,
} from "@PS/frontend/tools/sentry";

captureCrash(error, {feature: "game"}); // красный Issue
captureWarning(error, {feature: "api"}); // жёлтый Warning
sentryLog("Сцена загружена"); // Logs
captureRejectedThunk(action); // Logs
capturePromiseReject(error); // Logs для обработанного reject
```

Необработанные `throw`, `TypeError`, `ReferenceError` и `unhandledrejection` автоматически отправляются как критические `fatal` Issues.

## Отладка

```text
?sentryLogs=true
```

В console появятся сведения об инициализации, фильтрах и отправляемых событиях.
