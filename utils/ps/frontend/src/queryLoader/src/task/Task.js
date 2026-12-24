import {QueryEvents} from "../../constants/events";

export default class Task {
  children = null;

  constructor(task = {}, {eventBus, getContext = () => ({})} = {}) {
    this.eventBus = eventBus;
    this.getContext = getContext;
    this.weight = task.weight ?? 1;
    this.action = task.action ?? null;
    this.enabledFn = task.enabledFn ?? task.enabled ?? null;
    this.parallel = task.parallel ?? null;
    this.query = task.query ?? null;
  }

  isEnabled() {
    if (this.enabledFn == null) return true;
    if (typeof this.enabledFn !== "function") return !!this.enabledFn;

    try {
      return !!this.enabledFn(this.getContext());
    } catch {
      return false;
    }
  }

  async run(report) {
    if (!this.isEnabled()) {
      report(1);
      return;
    }

    if (this.parallel) {
      await this.runGroup(this.parallel, report, true);
      return;
    }

    if (this.query) {
      await this.runGroup(this.query, report, false);
      return;
    }

    report(0);

    if (this.action) {
      const response = await this.action({
        onProgress: report,
        getContext: this.getContext,
      });

      this.eventBus?.dispatchEvent({
        type: QueryEvents.TASK_COMPLETE,
        data: {response},
      });
    }

    report(1);
  }

  async runGroup(source, report, parallel) {
    const items =
      typeof source === "function" ? await source({onProgress: report, getContext: this.getContext}) : source;

    if (!Array.isArray(items) || !items.length) {
      report(1);
      return;
    }

    const opts = {eventBus: this.eventBus, getContext: this.getContext};
    this.children = items.map(item => new Task(item, opts));

    if (parallel) await Task.runParallel(this.children, report);
    else await Task.runSequential(this.children, report);
  }

  static prepare(tasks) {
    const enabled = tasks.filter(task => task.isEnabled());
    const totalWeight = enabled.reduce((sum, task) => sum + task.weight, 0);
    return {enabled, totalWeight};
  }

  static async runSequential(tasks, report) {
    const {enabled, totalWeight} = Task.prepare(tasks);
    if (!enabled.length) {
      report(1);
      return;
    }

    let done = 0;

    for (const task of enabled) {
      const span = task.weight / totalWeight;
      await task.run(local => report(done + local * span));
      done += span;
      report(done);
    }
  }

  static async runParallel(tasks, report) {
    const {enabled, totalWeight} = Task.prepare(tasks);
    if (!enabled.length) {
      report(1);
      return;
    }

    const shares = enabled.map(task => task.weight / totalWeight);
    const local = enabled.map(() => 0);
    const sync = () => report(local.reduce((sum, p, i) => sum + p * shares[i], 0));

    sync();
    await Promise.all(
      enabled.map((task, i) =>
        task.run(progress => {
          local[i] = progress;
          sync();
        }),
      ),
    );
    report(1);
  }

  destroy() {
    this.children?.forEach(child => child.destroy());
    this.children = null;
    this.eventBus = null;
    this.getContext = null;
    this.action = null;
    this.enabledFn = null;
    this.parallel = null;
    this.query = null;
  }
}
