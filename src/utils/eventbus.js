/**
 * @module EventBus - 轻量事件总线
 *
 * @description 基于 DOM CustomEvent 的简单事件中心,用于模块间通信。
 *
 * @responsibilities
 * - 注册/移除事件监听
 * - 触发事件并传递负载数据
 * - 提供缓冲触发,避免高频事件阻塞 UI
 *
 * @input
 * - 事件名与负载数据
 *
 * @output
 * - 监听回调触发结果
 *
 * @dependencies
 * - document.addEventListener / CustomEvent
 */
export default class EventBus {
  static listeners = {};
  static bufferedEvents = new Map();
  static bufferedTimer = null;

  /**
   * 注册事件监听,并记录回调以便后续移除。
   * @param {string} event - 事件名称
   * @param {(data: any) => void} callback - 事件触发时执行的回调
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
   * 触发自定义事件并传递数据。
   * @param {string} event - 事件名称
   * @param {any} data - 事件负载数据
   */
  static emit(event, data) {
    document.dispatchEvent(
      new CustomEvent(event, {
        detail: data,
      }),
    );
  }

  /**
   * 缓冲触发事件,把同名事件合并到下一帧统一发送。
   * @param {string} event - 事件名称
   * @param {any} data - 事件负载数据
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

    // 等下一帧渲染后再触发,避免高频事件卡顿 UI。
    // 这样拖拽滑块或切换开关时不会阻塞交互。
    if (typeof requestAnimationFrame === 'function') {
      this.bufferedTimer = requestAnimationFrame(() => {
        this.bufferedTimer = setTimeout(flush, 0);
      });
      return;
    }

    this.bufferedTimer = setTimeout(flush, 0);
  }

  /**
   * 移除指定事件的监听回调。
   * @param {string} event - 事件名称
   * @param {(data: any) => void} callback - 之前注册的回调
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
   * 注册一次性监听,触发一次后自动移除。
   * @param {string} event - 事件名称
   * @param {(data: any) => void} callback - 事件触发回调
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
   * 在捕获阶段注册监听,确保尽可能先收到事件。
   * @param {string} event - 事件名称
   * @param {(data: any) => void} callback - 事件触发回调
   */
  static prepend(event, callback) {
    const listener = (e) => callback(e.detail);
    document.addEventListener(
      event,
      listener,
      true, // 使用捕获阶段,让监听更早执行
    );
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].unshift({ callback, listener, options: true });
  }

  /**
   * 注册一次性捕获监听,触发一次后自动移除。
   * @param {string} event - 事件名称
   * @param {(data: any) => void} callback - 事件触发回调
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
   * 获取指定事件的回调列表。
   * @param {string} event - 事件名称
   * @returns {Array<Function>} 回调函数数组
   */
  static getListeners(event) {
    return (this.listeners[event] || []).map((entry) => entry.callback);
  }

  /**
   * 获取当前已注册监听的事件名列表。
   * @returns {string[]} 事件名数组
   */
  static eventNames() {
    return Object.keys(this.listeners);
  }

  /**
   * 清理所有事件监听,用于重置或销毁。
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
