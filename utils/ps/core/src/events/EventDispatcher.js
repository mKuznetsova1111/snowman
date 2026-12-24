import EventEmitter from "eventemitter3";

class EventDispatcher extends EventEmitter {
  dispatchInterceptors = new Set();

  addEventListener(type, listener) {
    return this.on(...arguments);
  }

  removeEventListener(type, listener) {
    return this.off(...arguments);
  }

  addDispatchInterceptor(interceptor) {
    if (typeof interceptor !== "function") return () => {};
    this.dispatchInterceptors.add(interceptor);
    return () => this.removeDispatchInterceptor(interceptor);
  }

  removeDispatchInterceptor(interceptor) {
    this.dispatchInterceptors.delete(interceptor);
  }

  dispatchEvent(event) {
    const result = this.emit(event.type, event);
    this.dispatchInterceptors.forEach(interceptor => interceptor(event));
    return result;
  }
}

export {EventDispatcher};
