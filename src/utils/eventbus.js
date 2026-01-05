export default class EventBus {
  static listeners = {};
  static bufferedEvents = new Map();
  static bufferedTimer = null;

  /**
   * The on function adds an event listener to the document, and then pushes the callback function into
   * the listeners array.
   * @param event - The event name
   * @param callback - The function to be called when the event is triggered.
   */
  static on(event, callback) {
    const listener = (e) => callback(e.detail);
    document.addEventListener(event, listener);
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push({ callback, listener, options: false });
  }

  /**
   * It creates a new custom event, and dispatches it
   * @param event - The name of the event you want to emit.
   * @param data - The data you want to pass to the event.
   */
  static emit(event, data) {
    document.dispatchEvent(
      new CustomEvent(event, {
        detail: data,
      }),
    );
  }

  /**
   * Buffer emits to coalesce repeated events (e.g. slider drags) into a single frame.
   * @param event - The name of the event you want to emit.
   * @param data - The data you want to pass to the event.
   */
  static emitBuffered(event, data) {
    const pendingForEvent = this.bufferedEvents.get(event) || new Set();
    pendingForEvent.add(data);
    this.bufferedEvents.set(event, pendingForEvent);

    if (this.bufferedTimer) {
      return;
    }

    const flush = () => {
      this.bufferedTimer = null;
      const pending = this.bufferedEvents;
      this.bufferedEvents = new Map();
      pending.forEach((payloads, eventName) => {
        payloads.forEach((payload) => {
          this.emit(eventName, payload);
        });
      });
    };

    // Flush *after* the next paint to avoid blocking INP-sensitive frames.
    // This keeps slider/toggle UI responsive while applying settings asynchronously.
    if (typeof requestAnimationFrame === 'function') {
      this.bufferedTimer = requestAnimationFrame(() => {
        this.bufferedTimer = setTimeout(flush, 0);
      });
      return;
    }

    this.bufferedTimer = setTimeout(flush, 0);
  }

  /**
   * It removes an event listener from the document and removes the callback from the listeners array
   * @param event - The event to listen for.
   * @param callback - The function to be called when the event is triggered.
   */
  static off(event, callback) {
    const entries = this.listeners[event];
    if (!entries || entries.length === 0) return;

    const remaining = [];
    for (const entry of entries) {
      if (entry.callback === callback) {
        document.removeEventListener(event, entry.listener, entry.options);
      } else {
        remaining.push(entry);
      }
    }

    this.listeners[event] = remaining;
  }

  /**
   * The once function takes an event and a callback, and then adds a listener to the event that calls
   * the callback with the event's detail, and then removes the listener.
   * @param event - The event name
   * @param callback - The function to be called when the event is triggered.
   */
  static once(event, callback) {
    const listener = (e) => {
      callback(e.detail);
      this.off(event, callback);
    };
    document.addEventListener(event, listener);
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push({ callback, listener, options: false });
  }

  /**
   * It adds a listener to the beginning of the event listener queue.
   * @param event - The name of the event to listen for.
   * @param callback - The function to be called when the event is triggered.
   */
  static prepend(event, callback) {
    const listener = (e) => callback(e.detail);
    document.addEventListener(
      event,
      listener,
      true, // set `useCapture` to `true` to insert the listener at the beginning
    );
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].unshift({ callback, listener, options: true });
  }

  /**
   * It adds an event listener to the document that will be called before any other event listeners for
   * the same event
   * @param event - The name of the event to listen for.
   * @param callback - The function to be called when the event is triggered.
   */
  static prependOnce(event, callback) {
    const listener = (e) => {
      callback(e.detail);
      this.off(event, callback);
    };
    document.addEventListener(
      event,
      listener,
      true, // set `useCapture` to `true` to insert the listener at the beginning
    );
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].unshift({ callback, listener, options: true });
  }

  /**
   * If the event exists, return the listeners for that event, otherwise return an empty array.
   * @param event - The event name.
   * @returns An array of listeners for the event.
   */
  static getListeners(event) {
    return (this.listeners[event] || []).map((entry) => entry.callback);
  }

  /**
   * It returns an array of all the event names that have listeners attached to them.
   * @returns An array of the keys of the listeners object.
   */
  static eventNames() {
    return Object.keys(this.listeners);
  }

  /**
   * It removes all event listeners from the document.
   */
  static removeAllListeners() {
    Object.keys(this.listeners).forEach((event) => {
      this.listeners[event].forEach(({ listener, options }) =>
        document.removeEventListener(event, listener, options),
      );
    });
    this.listeners = {};
  }
}
