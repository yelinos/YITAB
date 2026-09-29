import { Header } from '../Header';

/**
 * 设置分区骨架:按需渲染分区标题,内容原样透传。
 * 替代各分区组件重复的 `showHeader ? <Header/> : null` 包裹样板。
 */
const SectionShell = ({ showHeader = true, title, hideTitle = false, children }) => (
  <>
    {showHeader ? <Header title={title} hideTitle={hideTitle} /> : null}
    {children}
  </>
);

export { SectionShell as default, SectionShell };
