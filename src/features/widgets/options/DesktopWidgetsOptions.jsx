import variables from 'config/variables';

import { Row, Content, Action } from 'components/Layout/Settings';
import { Switch } from 'components/Form/Settings';
import { Button } from 'components/Elements';
import EventBus from 'utils/eventbus';

const ICONS_SECTION = 'modals.main.settings.sections.icons';

const startWidgetsEdit = () => {
  localStorage.setItem('desktopWidgetsEditing', 'true');
  EventBus.emitBuffered('refresh', 'widgets');
  EventBus.emit('desktop-widgets-edit');
};

const resetWidgetsLayout = () => {
  localStorage.removeItem('desktopWidgetsLayout');
  EventBus.emitBuffered('refresh', 'widgets');
};

const DesktopWidgetsOptions = ({ final = true }) => {
  return (
    <>
      <Row>
        <Content
          title={variables.getMessage(`${ICONS_SECTION}.widgets.time_title`) || '时间小组件'}
          subtitle={
            variables.getMessage(`${ICONS_SECTION}.widgets.time_subtitle`) ||
            '在桌面显示时间与日期'
          }
        />
        <Action>
          <Switch name="desktopWidgetTime" category="widgets" defaultValue={false} />
        </Action>
      </Row>

      <Row>
        <Content
          title={variables.getMessage(`${ICONS_SECTION}.widgets.weather_title`) || '天气小组件'}
          subtitle={
            variables.getMessage(`${ICONS_SECTION}.widgets.weather_subtitle`) ||
            '基于 IP 定位显示天气（无需定位权限）'
          }
        />
        <Action>
          <Switch name="desktopWidgetWeather" category="widgets" defaultValue={false} />
        </Action>
      </Row>

      <Row final={final}>
        <Content
          title={variables.getMessage(`${ICONS_SECTION}.widgets.layout_title`) || '摆放小组件'}
          subtitle={
            variables.getMessage(`${ICONS_SECTION}.widgets.layout_subtitle`) ||
            '拖拽移动、边缘缩放；小组件不会与搜索栏重叠，放入图标区域时图标会自动避让'
          }
        />
        <Action>
          <Button type="settings" label="编辑" onClick={startWidgetsEdit} />
          <Button type="secondary" label="重置" onClick={resetWidgetsLayout} />
        </Action>
      </Row>
    </>
  );
};

export { DesktopWidgetsOptions as default, DesktopWidgetsOptions };
