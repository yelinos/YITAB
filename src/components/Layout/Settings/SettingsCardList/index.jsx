import { Surface } from 'components/Elements/Surface';
/**
 * 设置分区卡片列表:统一 `settingsCard settings-section` 容器与 `--card-index` 变量。
 * @param {Array<{key: string, content: ReactNode}>} sections
 */
const SettingsCardList = ({ sections }) => (
  <>
    {sections.map((section, index) => (
      <Surface as="section"
        key={section.key}
        className="settingsCard settings-section"
        style={{ '--card-index': index }}
      >
        {section.content}
      </Surface>
    ))}
  </>
);

export { SettingsCardList as default, SettingsCardList };
