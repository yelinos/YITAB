import { Row, Content, Action } from '../Item';
import { Button } from 'components/Elements';

/**
 * "进入子页面"的入口行:标题与 settings 动作按钮。
 * 各设置分区此前以完全相同的 JSX 复制了 8 份。
 */
const SettingsEntryRow = ({ title, actionLabel, onOpen, final = false }) => (
  <Row final={final}>
    <Content title={title} />
    <Action>
      <Button type="settings" label={actionLabel} onClick={onOpen} />
    </Action>
  </Row>
);

export { SettingsEntryRow as default, SettingsEntryRow };
