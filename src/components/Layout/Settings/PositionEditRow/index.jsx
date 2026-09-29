import { Row, Content, Action } from '../Item';
import { Button } from 'components/Elements';

/**
 * "编辑位置 / 重置布局"入口行,搜索栏、图标区、桌面小组件三处共用。
 * 编辑态的写入与广播由 `utils/settings/editMode.js` 的 startFeatureEdit 统一处理。
 */
const PositionEditRow = ({
  title,
  subtitle,
  editLabel,
  resetLabel,
  onEdit,
  onReset,
  final = false,
}) => (
  <Row final={final}>
    <Content title={title} subtitle={subtitle} />
    <Action>
      <Button type="settings" label={editLabel} onClick={onEdit} />
      <Button type="secondary" label={resetLabel} onClick={onReset} />
    </Action>
  </Row>
);

export { PositionEditRow as default, PositionEditRow };
