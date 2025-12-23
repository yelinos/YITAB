import { memo } from 'react';

import variables from 'config/variables';

import { Checkbox, Dropdown, Radio, Slider } from 'components/Form/Settings';
import { Header, Row, Content, Action } from 'components/Layout/Settings';
import values from 'utils/data/slider_values.json';

const ENGLISH_FONTS = [
  { value: 'system', text: 'System Default' },
  { value: 'Lexend Deca', text: 'Lexend Deca' },
  { value: 'Montserrat', text: 'Montserrat' },
  { value: 'Arial', text: 'Arial' },
  { value: 'Helvetica', text: 'Helvetica' },
  { value: 'Georgia', text: 'Georgia' },
  { value: 'Times New Roman', text: 'Times New Roman' },
];

const CHINESE_FONTS = [
  { value: 'system', text: '系统默认' },
  { value: 'KaiTi', text: '楷体' },
  { value: 'STKaiti', text: '华文楷体' },
  { value: 'SimSun', text: '宋体' },
  { value: 'Microsoft YaHei', text: '微软雅黑' },
  { value: 'PingFang SC', text: '苹方' },
  { value: 'Noto Serif SC', text: '思源宋体' },
];
const SCALE_MARKS = values.zoom.filter((mark) => mark.value >= 50 && mark.value <= 200);

const ThemeSelection = () => (
  <Row>
    <Content
      title={variables.getMessage('modals.main.settings.sections.appearance.theme.title')}
      subtitle={variables.getMessage(
        'modals.main.settings.sections.appearance.theme.description',
      )}
    />
    <Action>
      <Radio
        name="theme"
        options={[
          {
            name: variables.getMessage('modals.main.settings.sections.appearance.theme.auto'),
            value: 'auto',
          },
          {
            name: variables.getMessage('modals.main.settings.sections.appearance.theme.light'),
            value: 'light',
          },
          {
            name: variables.getMessage('modals.main.settings.sections.appearance.theme.dark'),
            value: 'dark',
          },
        ]}
        category="other"
      />
    </Action>
  </Row>
);

const FontOptions = ({ final = false }) => {
  const fontWeight = 'modals.main.settings.sections.appearance.font.weight';
  return (
    <Row final={final}>
      <Content
        title={variables.getMessage('modals.main.settings.sections.appearance.font.title')}
        subtitle={variables.getMessage(
          'modals.main.settings.sections.appearance.font.description',
        )}
      />
      <Action>
        <Dropdown
          label={variables.getMessage('modals.main.settings.sections.appearance.font.english')}
          name="fontEnglish"
          category="other"
          items={ENGLISH_FONTS}
        />
        <Dropdown
          label={variables.getMessage('modals.main.settings.sections.appearance.font.chinese')}
          name="fontChinese"
          category="other"
          items={CHINESE_FONTS}
        />
        {/* names are taken from https://developer.mozilla.org/en-US/docs/Web/CSS/font-weight */}
        <Dropdown
          label={variables.getMessage(
            'modals.main.settings.sections.appearance.font.weight.title',
          )}
          name="fontweight"
          category="other"
          items={[
            {
              value: '100',
              text: variables.getMessage(fontWeight + '.thin'),
            },
            {
              value: '200',
              text: variables.getMessage(fontWeight + '.extra_light'),
            },
            {
              value: '300',
              text: variables.getMessage(fontWeight + '.light'),
            },
            {
              value: '400',
              text: variables.getMessage(fontWeight + '.normal'),
            },
            {
              value: '500',
              text: variables.getMessage(fontWeight + '.medium'),
            },
            {
              value: '600',
              text: variables.getMessage(fontWeight + '.semi_bold'),
            },
            {
              value: '700',
              text: variables.getMessage(fontWeight + '.bold'),
            },
            {
              value: '800',
              text: variables.getMessage(fontWeight + '.extra_bold'),
            },
          ]}
        />
        <Checkbox
          name="fontItalic"
          text={variables.getMessage(
            'modals.main.settings.sections.appearance.font.style.italic',
          )}
          category="other"
        />
      </Action>
    </Row>
  );
};

const ScaleOptions = ({ final = false }) => (
  <Row final={final}>
    <Content
      title={variables.getMessage('modals.main.settings.sections.appearance.scale.title')}
    />
    <Action>
      <Slider
        title={variables.getMessage('modals.main.settings.sections.appearance.scale.main')}
        name="screenScale"
        min="50"
        max="200"
        step="5"
        default="100"
        marks={SCALE_MARKS}
        category="other"
      />
      <Slider
        title={variables.getMessage('modals.main.settings.sections.appearance.scale.settings')}
        name="settingsScale"
        min="50"
        max="200"
        step="5"
        default="120"
        marks={SCALE_MARKS}
        category="other"
      />
    </Action>
  </Row>
);

function AppearanceOptions() {
  return (
    <>
      <Header
        title={variables.getMessage('modals.main.settings.sections.appearance.title')}
        report={false}
      />
      <ThemeSelection />
      <FontOptions />
      <ScaleOptions final={true} />
    </>
  );
}

const MemoizedAppearanceOptions = memo(AppearanceOptions);
export { MemoizedAppearanceOptions as default, MemoizedAppearanceOptions as AppearanceOptions };
