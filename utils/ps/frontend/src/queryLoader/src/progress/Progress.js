import {QueryEvents} from "../../constants/events";

/**
 * Progress одного load-сеанса.
 */
export class Progress {
  value = 0;

  constructor({eventBus, name}) {
    this.eventBus = eventBus;
    this.name = name;
  }

  set(value) {
    this.value = Math.min(1, Math.max(0, value));

    this.eventBus?.dispatchEvent({
      type: QueryEvents.PROGRESS,
      data: {
        name: this.name,
        progress: this.value,
      },
    });

    return this.value;
  }

  destroy() {
    this.eventBus = null;
  }
}
