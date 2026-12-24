import {EventDispatcher} from "utils/ps/core";
import {QueryEvents} from "../constants/events";
import Task from "./task/Task";
import {ProgressPool} from "./progress/ProgressPool";
import {SmoothProgress} from "./progress/SmoothProgress";

function mergeIntoContext(context, payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return;

  for (const key of Object.keys(payload)) {
    if (context[key] == null) context[key] = payload[key];
  }
}

export class QueryLoader {
  static get instance() {
    return (QueryLoader._instance ??= new QueryLoader());
  }

  eventBus = new EventDispatcher();
  pool = new ProgressPool({eventBus: this.eventBus});

  getProgress(key) {
    return this.pool.getProgress(key);
  }

  subscribe(key, listener) {
    return this.pool.subscribe(key, listener);
  }

  /**
   * @param {string} name
   * @param {object} options
   * @param {Array} options.query
   * @param {Function} [options.onProgress]
   * @param {Function} [options.getContext] () => mutable context
   * @param {number} [options.minDuration=0.4]
   * @returns {Promise<object>}
   */
  async load(name, {query, onProgress, getContext = () => ({}), minDuration = 0.4} = {}) {
    if (typeof getContext !== "function") {
      throw new TypeError("QueryLoader.load: getContext must be a function");
    }

    const context = getContext() ?? {};
    const getStableContext = () => context;

    this.pool.setProgress(name, 0);
    this.eventBus.dispatchEvent({type: QueryEvents.START, data: {name}});

    const smooth = new SmoothProgress({eventBus: this.eventBus, name, minDuration, onProgress});
    const onTaskComplete = ({data} = {}) => mergeIntoContext(context, data?.response);

    this.eventBus.addEventListener(QueryEvents.TASK_COMPLETE, onTaskComplete);

    const tasks = (query ?? []).map(item => new Task(item, {eventBus: this.eventBus, getContext: getStableContext}));

    try {
      const run = Task.runSequential(tasks, progress => smooth.setRealProgress(progress)).then(() => {
        smooth.markQueryDone();
      });

      if (smooth.minDurationMs) {
        await smooth.waitForCompletion(run);
      } else {
        await run;
        smooth.notify(1);
      }

      return context;
    } catch (error) {
      this.eventBus.dispatchEvent({type: QueryEvents.ERROR, data: {name, error}});
      throw error;
    } finally {
      this.eventBus.removeEventListener(QueryEvents.TASK_COMPLETE, onTaskComplete);
      tasks.forEach(task => task.destroy());
      smooth.destroy();
      this.eventBus.dispatchEvent({type: QueryEvents.COMPLETE, data: {name}});
    }
  }
}
