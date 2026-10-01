import EventBus from 'utils/eventbus';
import { local as localStorage } from 'utils/storage';

const REMINDER_EVENT = 'reminder';

export const showReminder = () => {
  // 与 default_settings.json 的写入链路一致,统一存 'true'/'false' 字符串,
  // 避免依赖 setItem 隐式 boolean→string 转换。
  localStorage.set('showReminder', 'true');
  EventBus.emit(REMINDER_EVENT, true);
};

export const hideReminder = () => {
  localStorage.set('showReminder', 'false');
  EventBus.emit(REMINDER_EVENT, false);
};

export const showReminderIfMissing = (selector) => {
  if (!selector) {
    return false;
  }

  if (document.querySelector(selector)) {
    return false;
  }

  showReminder();
  return true;
};

export const reminderEventName = REMINDER_EVENT;
