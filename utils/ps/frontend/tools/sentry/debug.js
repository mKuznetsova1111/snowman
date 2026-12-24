import {getSearch} from "../../src/window/search";

export function sentryDebug(label, data) {
  if (getSearch().sentryLogs !== "true") return;
  console.log(`[Sentry] ${label}`, data);
}
