import EventBus from 'utils/eventbus';
import { local as localStorage } from 'utils/storage';

const REMINDER_EVENT = 'reminder';

export const showReminder = () => {
  localStorage.set('showReminder', true);
  EventBus.emit(REMINDER_EVENT, true);
};

export const hideReminder = () => {
  localStorage.set('showReminder', false);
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
