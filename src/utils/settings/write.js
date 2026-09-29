/**
 * 设置项的统一写入链路:持久化 + 外部回调 + 顶栏提醒 + refresh 广播。
 * 此前 6 个表单控件与各 feature 的 ~18 个 handler 各自复制这套流程,现收口到此处。
 *
 * 顺序约束:localStorage 写入必须先于 onChange 回调(回调可能依赖新值),
 * showReminderIfMissing 命中时跳过 refresh(设置弹窗未挂载 element 时无刷新必要)。
 */
import EventBus from 'utils/eventbus';
import { EVENT } from 'config/events';
import { showReminderIfMissing } from 'utils/reminder';
import { local as localStorage } from 'utils/storage';

export const writeSetting = (name, value, { category, element, onChange } = {}) => {
  localStorage.set(name, value);

  if (onChange) {
    onChange(value);
  }

  if (showReminderIfMissing(element)) {
    return;
  }

  EventBus.emitBuffered(EVENT.REFRESH, category);
};
