import {baseProducer} from "@PS/core";

const bridges = new WeakMap();

class GameEventBridge {
  static attach({eventBus, name}) {
    if (!eventBus?.addDispatchInterceptor) return null;

    bridges.get(eventBus)?.destroy();

    const bridge = new GameEventBridge({eventBus, name});
    bridges.set(eventBus, bridge);

    return bridge;
  }

  constructor({eventBus, name}) {
    this.eventBus = eventBus;
    this.name = name;
    this.detach = eventBus.addDispatchInterceptor(this.handleEvent);
  }

  handleEvent = event => {
    if (!event?.type) return;

    const warn = error => console.warn("GameEventBridge: failed to publish event", error);

    try {
      baseProducer
        .publish({
          topic: "game",
          type: "event",
          data: {
            forceRemove: true,
            name: this.name,
            event: event.type,
            data: this.getEventData(event),
          },
        })
        .catch(warn);
    } catch (error) {
      warn(error);
    }
  };

  getEventData(event) {
    const {type, data, ...rest} = event;
    if (!Object.keys(rest).length) return data ?? {};
    return Object.prototype.hasOwnProperty.call(event, "data") ? {...rest, data} : rest;
  }

  destroy() {
    this.detach?.();
    this.detach = null;
    if (bridges.get(this.eventBus) === this) bridges.delete(this.eventBus);
    this.eventBus = null;
  }
}

export {GameEventBridge};
