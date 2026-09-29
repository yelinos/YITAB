import EventBus from 'utils/eventbus';
import { EVENT } from 'config/events';
import { local as localStorage } from 'utils/storage';

/**
 * 进入某个功能区域的位置编辑模式:写入编辑标记,广播 refresh,
 * 并向该功能发送专属编辑事件(由 SettingsLauncher 订阅以关闭设置弹窗)。
 * 此前搜索栏/图标区/小组件三处各自复制这套流程。
 * @param {{ editingKey: string, event?: string, category?: string }} config
 */
export const startFeatureEdit = ({ editingKey, event, category }) => {
  localStorage.set(editingKey, 'true');
  EventBus.emitBuffered(EVENT.REFRESH, category);
  if (event) {
    EventBus.emit(event);
  }
};
